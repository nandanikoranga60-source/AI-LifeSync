import {
  estimateWellnessAge,
  type WellnessAgeInput,
  type WellnessAgeResult,
} from '../../../domain/wellness/WellnessAge';

/**
 * Application use case for the wellness-age estimate. Stateless — it delegates to
 * the domain model. This is the seam where a future ML-service-backed estimator
 * (Python XGBoost) can be swapped in behind the same interface.
 */
export class EstimateWellnessAge {
  execute(input: WellnessAgeInput): WellnessAgeResult {
    return estimateWellnessAge(input);
  }
}
