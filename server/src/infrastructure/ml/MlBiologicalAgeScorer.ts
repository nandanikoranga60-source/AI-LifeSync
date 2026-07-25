import { logger as defaultLogger } from '../../core/logger';
import type { BiologicalAgeScorer } from '../../domain/biological-age/ports';
import type { BiologicalAgeInput, BiologicalAgeScore } from '../../domain/biological-age/types';
import type { MlServiceClient } from './MlServiceClient';

type Logger = Pick<typeof defaultLogger, 'debug' | 'info' | 'warn' | 'error'>;

/**
 * ML-backed {@link BiologicalAgeScorer}.
 *
 * Delegates scoring to the Python ML service via {@link MlServiceClient}, and
 * transparently falls back to an injected rule-based scorer whenever the service
 * is unavailable, times out, errors, or returns data that fails validation. A
 * scoring request therefore NEVER fails because of the ML service — the caller
 * always receives a valid score, from the model when possible and from the rule
 * engine otherwise. Every fallback is logged.
 *
 * The class is a drop-in for the rule-based scorer: same async port, same result
 * shape, so nothing downstream (projection engine, mapper, HTTP contract) changes.
 */
export class MlBiologicalAgeScorer implements BiologicalAgeScorer {
  constructor(
    private readonly client: MlServiceClient,
    private readonly fallback: BiologicalAgeScorer,
    private readonly log: Logger = defaultLogger,
  ) {}

  async score(input: BiologicalAgeInput): Promise<BiologicalAgeScore> {
    const [score] = await this.scoreMany([input]);
    return score!;
  }

  async scoreMany(inputs: BiologicalAgeInput[]): Promise<BiologicalAgeScore[]> {
    if (inputs.length === 0) return [];

    const startedAt = Date.now();
    try {
      const scores = await this.client.scoreBiologicalAge(inputs);
      this.log.debug('ML scorer succeeded', {
        count: inputs.length,
        latencyMs: Date.now() - startedAt,
      });
      return scores;
    } catch (err) {
      this.log.warn('ML scorer failed — falling back to rule-based engine', {
        count: inputs.length,
        latencyMs: Date.now() - startedAt,
        error: err instanceof Error ? `${err.name}: ${err.message}` : String(err),
      });
      return this.fallback.scoreMany(inputs);
    }
  }
}
