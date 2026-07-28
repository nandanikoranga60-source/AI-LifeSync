import type { LabBiologicalAgeClient } from '../../../infrastructure/ml/LabBiologicalAgeClient';
import type { LabBiologicalAgeInput, LabBiologicalAgeResult } from '../dto/lab-biological-age.dto';

/**
 * Lab-Based Biological Age use case.
 *
 * Stateless pass-through to the model service — all of the calculation lives in
 * the Random Forest, so there is no domain logic to place here. It exists to keep
 * the controller transport-only and to give the feature a seam for testing.
 *
 * This intentionally does NOT touch the lifestyle biological-age module: no
 * shared scorer, no shared client, no fallback between the two. They are
 * different estimates from different data and must not be silently swapped.
 */
export class EstimateLabBiologicalAge {
  constructor(private readonly client: LabBiologicalAgeClient) {}

  async execute(input: LabBiologicalAgeInput): Promise<LabBiologicalAgeResult> {
    return this.client.estimate(input);
  }
}
