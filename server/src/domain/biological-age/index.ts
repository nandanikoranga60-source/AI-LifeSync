/**
 * Biological Age Projection — domain public API.
 *
 * `projectBiologicalAge(input)` is the single entry point the application layer
 * calls. It composes the scorer (ML-swappable), the projection engine, the
 * recommendation generator and the insight generator into one result.
 */

import { RuleBasedBiologicalAgeScorer } from './RuleBasedBiologicalAgeScorer';
import type { BiologicalAgeScorer } from './ports';
import { projectScenarios } from './ProjectionEngine';
import { generateRecommendations } from './recommendations';
import { generateInsights } from './insights';
import type { BiologicalAgeInput, BiologicalAgeProjectionResult } from './types';

const DISCLAIMER =
  'This is an educational, lifestyle-based projection — not a clinical biological age, diagnosis, or medical advice. Talk to a healthcare professional about your health.';

/** Default scorer used when the caller does not inject one. */
const defaultScorer: BiologicalAgeScorer = new RuleBasedBiologicalAgeScorer();

/**
 * Compute the full biological-age projection for a set of assessment inputs.
 *
 * @param input  Validated assessment input.
 * @param scorer Optional scorer override — inject an ML-backed scorer here to
 *               replace the rule-based engine without touching callers.
 */
export async function projectBiologicalAge(
  input: BiologicalAgeInput,
  scorer: BiologicalAgeScorer = defaultScorer,
): Promise<BiologicalAgeProjectionResult> {
  // The three scoring workloads (point score, scenario projection, recommendation
  // probes) are independent, so run them concurrently — for an ML scorer this is
  // three parallel batched round-trips rather than a serial chain.
  const [score, scenarios, recommendations] = await Promise.all([
    scorer.score(input),
    projectScenarios(input, scorer),
    generateRecommendations(input, scorer),
  ]);
  const insights = generateInsights(score, scenarios, recommendations);

  return { score, scenarios, recommendations, insights, disclaimer: DISCLAIMER };
}

export { RuleBasedBiologicalAgeScorer } from './RuleBasedBiologicalAgeScorer';
export { projectScenarios, HORIZONS } from './ProjectionEngine';
export type { BiologicalAgeScorer } from './ports';
export * from './types';
