import { z } from 'zod';
import { logger as defaultLogger } from '../../core/logger';
import { ServiceUnavailableError, BadRequestError } from '../../core/errors';
import {
  LAB_FIELDS,
  NHANES_LABELS,
  type LabBiologicalAgeInput,
  type LabBiologicalAgeResult,
} from '../../application/lab-biological-age/dto/lab-biological-age.dto';

/**
 * HTTP client for the Python model service's `POST /biological-age` endpoint.
 *
 * Deliberately SEPARATE from {@link MlServiceClient}, which serves the lifestyle
 * module's (currently disabled) scorer seam at `/biological-age/score`. The two
 * clients share no code and no configuration path, so neither feature can reach
 * the other's endpoint — see the note in `MlServiceClient` and `ml/README.md`.
 *
 * Unlike the lifestyle scorer there is NO fallback here: this feature exists only
 * to surface the model, so an unreachable service is a 503, not a silent
 * substitution with a different calculation.
 */

const ESTIMATE_PATH = '/biological-age';

export interface LabBiologicalAgeClientConfig {
  baseUrl: string;
  apiKey: string;
  timeoutMs: number;
  retries: number;
}

type Logger = Pick<typeof defaultLogger, 'debug' | 'info' | 'warn' | 'error'>;

/** The ML service's response, validated before it is trusted. */
const mlResponseSchema = z.object({
  biological_age: z.number().finite(),
  chronological_age: z.number().finite(),
  age_delta: z.number().finite(),
  mortality_risk: z.number().min(0).max(1),
  horizon_months: z.number().int().positive(),
  cohort_risk_at_age: z.number().min(0).max(1),
  band: z.enum(['younger', 'on_track', 'older']),
  imputed_features: z.array(z.string()),
  model_trained_at: z.string(),
});

class MlHttpStatusError extends Error {
  constructor(
    readonly status: number,
    readonly body: string,
  ) {
    super(`ML service responded ${status}`);
    this.name = 'MlHttpStatusError';
  }
}

const toMessage = (err: unknown): string =>
  err instanceof Error ? `${err.name}: ${err.message}` : String(err);

/** Timeouts, network errors and 5xx are transient; 4xx is not. */
function isRetriable(err: unknown): boolean {
  if (err instanceof MlHttpStatusError) return err.status >= 500;
  if (err instanceof Error) return err.name === 'AbortError' || err.name === 'TypeError';
  return false;
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export class LabBiologicalAgeClient {
  private readonly baseUrl: string;

  constructor(
    private readonly config: LabBiologicalAgeClientConfig,
    private readonly log: Logger = defaultLogger,
  ) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, '');
  }

  async estimate(input: LabBiologicalAgeInput): Promise<LabBiologicalAgeResult> {
    const raw = await this.postWithRetry(this.toWireRequest(input));
    const parsed = mlResponseSchema.safeParse(raw);
    if (!parsed.success) {
      this.log.error('Malformed response from the biological-age model', {
        issues: parsed.error.issues.map((i) => i.path.join('.') || '(root)'),
      });
      throw new ServiceUnavailableError('The biological-age model returned an unreadable response.');
    }
    return this.toResult(parsed.data);
  }

  /** camelCase API shape -> the snake_case body the model expects. */
  private toWireRequest(input: LabBiologicalAgeInput): Record<string, unknown> {
    const body: Record<string, unknown> = { age: input.age, sex: input.sex };
    for (const field of LAB_FIELDS) {
      const value = (input as Record<string, unknown>)[field.key];
      // Omit rather than send null: the model treats an absent key as "impute me".
      if (value !== undefined && value !== null) body[field.wire] = value;
    }
    return body;
  }

  private toResult(data: z.infer<typeof mlResponseSchema>): LabBiologicalAgeResult {
    return {
      biologicalAge: data.biological_age,
      chronologicalAge: data.chronological_age,
      ageDelta: data.age_delta,
      mortalityRisk: data.mortality_risk,
      horizonMonths: data.horizon_months,
      cohortRiskAtAge: data.cohort_risk_at_age,
      band: data.band,
      // Translate NHANES codes (LBXRDW) into something a user can read.
      imputedFeatures: data.imputed_features.map((code) => NHANES_LABELS[code] ?? code),
      modelTrainedAt: data.model_trained_at,
    };
  }

  private async postWithRetry(body: unknown): Promise<unknown> {
    const url = `${this.baseUrl}${ESTIMATE_PATH}`;
    const maxAttempts = this.config.retries + 1;

    for (let attempt = 1; ; attempt += 1) {
      try {
        return await this.postOnce(url, body);
      } catch (err) {
        const canRetry = attempt < maxAttempts && isRetriable(err);
        this.log.warn('Lab biological-age request failed', {
          url,
          attempt,
          maxAttempts,
          retrying: canRetry,
          error: toMessage(err),
        });
        if (canRetry) {
          await sleep(Math.min(150 * 2 ** (attempt - 1), 1000));
          continue;
        }
        throw this.toAppError(err);
      }
    }
  }

  /**
   * Map transport/HTTP failures onto the app's error hierarchy.
   *
   * The model's own 422 means the payload was out of range; surface that as a
   * client error rather than dressing it up as an outage. Everything else --
   * unreachable service, a 503 because the artifact has not been trained, a bad
   * API key -- is an upstream availability problem from the caller's side.
   */
  private toAppError(err: unknown): Error {
    if (err instanceof MlHttpStatusError) {
      if (err.status === 422) {
        return new BadRequestError('The model rejected these values as out of range.');
      }
      if (err.status === 401) {
        this.log.error('Model service rejected the API key (check ML_API_KEY)');
        return new ServiceUnavailableError('The biological-age model is not correctly configured.');
      }
      if (err.status === 503) {
        return new ServiceUnavailableError(
          'The biological-age model has not been trained yet. Run the training pipeline in ml/.',
        );
      }
    }
    return new ServiceUnavailableError('The biological-age model service is unavailable.');
  }

  private async postOnce(url: string, body: unknown): Promise<unknown> {
    const res = await this.fetchWithTimeout(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-Key': this.config.apiKey },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new MlHttpStatusError(res.status, await res.text().catch(() => ''));
    return res.json();
  }

  private async fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.config.timeoutMs);
    try {
      return await fetch(url, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  /** Probe the model service. Never throws. */
  async health(): Promise<{ healthy: boolean; status: number | null; latencyMs: number; error?: string }> {
    const start = Date.now();
    try {
      const res = await this.fetchWithTimeout(`${this.baseUrl}/health`, { method: 'GET' });
      return { healthy: res.ok, status: res.status, latencyMs: Date.now() - start };
    } catch (err) {
      return { healthy: false, status: null, latencyMs: Date.now() - start, error: toMessage(err) };
    }
  }
}
