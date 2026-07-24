import type { BiologicalAgeInput, BiologicalAgeScore } from './types';

/**
 * Port for the point-in-time biological-age scorer.
 *
 * This is the seam that keeps the module ML-ready. The projection engine,
 * recommendation generator and API layer all depend on THIS interface — never on
 * a concrete scorer. Today it is satisfied by {@link RuleBasedBiologicalAgeScorer};
 * a future implementation can call a trained model (e.g. the Python service in
 * `ml/`) and return the same shape with zero downstream changes.
 *
 * A scorer MUST be a pure function of its input (no I/O side effects that change
 * the result) so the projection engine can call it repeatedly on hypothetical
 * "what-if" profiles.
 */
export interface BiologicalAgeScorer {
  score(input: BiologicalAgeInput): BiologicalAgeScore;
}
