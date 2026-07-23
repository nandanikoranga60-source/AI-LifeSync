import { apiClient } from '@/services/api-client';
import type { ApiEnvelope } from '@/types';
import type { WellnessAgeInput, WellnessAgeResult } from './types';

export const wellnessApi = {
  async estimate(input: WellnessAgeInput): Promise<WellnessAgeResult> {
    const res = await apiClient.post<ApiEnvelope<WellnessAgeResult>>(
      '/wellness-age/estimate',
      input,
    );
    return res.data.data;
  },
};
