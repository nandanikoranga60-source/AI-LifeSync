import {
  projectBiologicalAge,
  RuleBasedBiologicalAgeScorer,
  type BiologicalAgeInput,
  type BiologicalAgeProjectionResult,
  type BiologicalAgeScorer,
} from '../../../domain/biological-age';

/**
 * Application use case for the biological-age projection. Stateless — it
 * delegates to the domain and returns the raw domain result (the HTTP mapper
 * shapes the wire response).
 *
 * The scorer is injected, defaulting to the rule-based engine. THIS is the seam
 * where a Python/ML-backed scorer is swapped in: pass a different
 * {@link BiologicalAgeScorer} here and the entire API contract stays identical.
 */
export class ProjectBiologicalAge {
  constructor(private readonly scorer: BiologicalAgeScorer = new RuleBasedBiologicalAgeScorer()) {}

  async execute(input: BiologicalAgeInput): Promise<BiologicalAgeProjectionResult> {
    return projectBiologicalAge(input, this.scorer);
  }
}
