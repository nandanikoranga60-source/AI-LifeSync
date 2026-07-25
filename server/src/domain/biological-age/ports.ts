import type { BiologicalAgeInput, BiologicalAgeScore } from './types';

/**
 * Port for the point-in-time biological-age scorer.
 *
 * This is the seam that keeps the module ML-ready. The projection engine,
 * recommendation generator and API layer all depend on THIS interface — never on
 * a concrete scorer. Today it is satisfied by {@link RuleBasedBiologicalAgeScorer}
 * (a pure in-process computation) and by the ML-backed adapter, which calls the
 * Python service in `ml/` and falls back to the rule-based engine on any failure.
 *
 * The interface is ASYNC and offers a BATCH method because a single projection
 * request scores many hypothetical "what-if" profiles (the current profile plus
 * the improved/optimized scenarios and every single-habit recommendation probe).
 * A remote scorer must be able to price all of those in one round-trip rather than
 * one network call per profile — so callers should prefer {@link scoreMany}.
 *
 * A scorer MUST be deterministic in its result for a given input (a repeated call
 * with the same profile yields the same score) so the projection engine can call
 * it repeatedly on hypothetical profiles without side effects on the outcome.
 */
export interface BiologicalAgeScorer {
  /** Score a single profile. */
  score(input: BiologicalAgeInput): Promise<BiologicalAgeScore>;
  /**
   * Score many profiles in one call. Returns one score per input, in the same
   * order, with `result.length === inputs.length`. Remote implementations send a
   * single batched request; the rule-based engine maps in-process.
   */
  scoreMany(inputs: BiologicalAgeInput[]): Promise<BiologicalAgeScore[]>;
}
