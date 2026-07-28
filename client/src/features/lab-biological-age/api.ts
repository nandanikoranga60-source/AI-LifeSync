import { apiClient } from '@/services/api-client';
import type { ApiEnvelope } from '@/types';
import type { LabBiologicalAgeInput, LabBiologicalAgeResult } from './types';

/**
 * Thin API wrapper for POST /api/lab-biological-age/estimate.
 *
 * Note the path: this is the Random-Forest feature, distinct from
 * /api/biological-age/project which serves the lifestyle projection.
 */
export const labBiologicalAgeApi = {
  async estimate(input: LabBiologicalAgeInput): Promise<LabBiologicalAgeResult> {
    const res = await apiClient.post<ApiEnvelope<LabBiologicalAgeResult>>(
      '/lab-biological-age/estimate',
      input,
    );
    return res.data.data;
  },
};
