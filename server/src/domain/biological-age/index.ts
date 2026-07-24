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
export function projectBiologicalAge(
  input: BiologicalAgeInput,
  scorer: BiologicalAgeScorer = defaultScorer,
): BiologicalAgeProjectionResult {
  const score = scorer.score(input);
  const scenarios = projectScenarios(input, scorer);
  const recommendations = generateRecommendations(input, scorer);
  const insights = generateInsights(score, scenarios, recommendations);

  return { score, scenarios, recommendations, insights, disclaimer: DISCLAIMER };
}

export { RuleBasedBiologicalAgeScorer } from './RuleBasedBiologicalAgeScorer';
export { projectScenarios, HORIZONS } from './ProjectionEngine';
export type { BiologicalAgeScorer } from './ports';
export * from './types';
