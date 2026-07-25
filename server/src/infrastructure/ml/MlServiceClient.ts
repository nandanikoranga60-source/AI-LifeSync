import { logger as defaultLogger } from '../../core/logger';
import type { BiologicalAgeInput, BiologicalAgeScore } from '../../domain/biological-age/types';
import { parseMlScores } from './ml-score.schema';

/**
 * Low-level HTTP client for the Python ML inference service (`ml/`).
 *
 * Owns transport concerns ONLY: request building, the `X-API-Key` header, a
 * per-attempt timeout via AbortController, bounded retries with backoff, response
 * validation, and structured logging. It throws on any failure; deciding what to
 * do about a failure (fall back to the rule-based engine) is the adapter's job
 * (see {@link MlBiologicalAgeScorer}).
 */

export interface MlServiceConfig {
  /** Base URL of the ML service, e.g. http://127.0.0.1:8000 (no trailing slash). */
  baseUrl: string;
  /** Shared secret sent as the `X-API-Key` header. */
  apiKey: string;
  /** Per-attempt timeout in milliseconds. */
  timeoutMs: number;
  /** Number of RETRIES after the first attempt (0 = a single attempt). */
  retries: number;
}

export interface MlHealthStatus {
  healthy: boolean;
  /** HTTP status of the health probe, or null if the request never completed. */
  status: number | null;
  latencyMs: number;
  error?: string;
}

type Logger = Pick<typeof defaultLogger, 'debug' | 'info' | 'warn' | 'error'>;

const SCORE_PATH = '/biological-age/score';
const HEALTH_PATH = '/health';

/** Error raised for a non-2xx HTTP response, carrying the status for retry logic. */
class MlHttpStatusError extends Error {
  constructor(readonly status: number) {
    super(`ML service responded ${status}`);
    this.name = 'MlHttpStatusError';
  }
}

const toMessage = (err: unknown): string =>
  err instanceof Error ? `${err.name}: ${err.message}` : String(err);

/** Timeouts (AbortError), network errors (TypeError) and 5xx are worth retrying. */
function isRetriable(err: unknown): boolean {
  if (err instanceof MlHttpStatusError) return err.status >= 500;
  if (err instanceof Error) return err.name === 'AbortError' || err.name === 'TypeError';
  return false;
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export class MlServiceClient {
  private readonly baseUrl: string;

  constructor(
    private readonly config: MlServiceConfig,
    private readonly log: Logger = defaultLogger,
  ) {
    // Normalize once so callers can pass a URL with or without a trailing slash.
    this.baseUrl = config.baseUrl.replace(/\/+$/, '');
  }

  /** Score a batch of profiles. Throws on transport, HTTP or validation failure. */
  async scoreBiologicalAge(inputs: BiologicalAgeInput[]): Promise<BiologicalAgeScore[]> {
    const data = await this.postWithRetry(SCORE_PATH, { inputs });
    return parseMlScores(data, inputs.length);
  }

  /** Probe the ML service's health endpoint. Never throws — returns a status. */
  async health(): Promise<MlHealthStatus> {
    const start = Date.now();
    try {
      const res = await this.fetchWithTimeout(`${this.baseUrl}${HEALTH_PATH}`, { method: 'GET' });
      return { healthy: res.ok, status: res.status, latencyMs: Date.now() - start };
    } catch (err) {
      return { healthy: false, status: null, latencyMs: Date.now() - start, error: toMessage(err) };
    }
  }

  private async postWithRetry(path: string, body: unknown): Promise<unknown> {
    const url = `${this.baseUrl}${path}`;
    const maxAttempts = this.config.retries + 1;

    for (let attempt = 1; ; attempt += 1) {
      try {
        return await this.postOnce(url, body);
      } catch (err) {
        const canRetry = attempt < maxAttempts && isRetriable(err);
        this.log.warn('ML request attempt failed', {
          url,
          attempt,
          maxAttempts,
          retrying: canRetry,
          error: toMessage(err),
        });
        if (!canRetry) throw err;
        // Exponential backoff: 150ms, 300ms, 600ms, ... (bounded).
        await sleep(Math.min(150 * 2 ** (attempt - 1), 1000));
      }
    }
  }

  private async postOnce(url: string, body: unknown): Promise<unknown> {
    const res = await this.fetchWithTimeout(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': this.config.apiKey,
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new MlHttpStatusError(res.status);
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
}
