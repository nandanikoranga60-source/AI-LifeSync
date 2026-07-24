import { apiClient } from '@/services/api-client';
import type { ApiEnvelope } from '@/types';
import type { BiologicalAgeInput, BiologicalAgeResult } from '../types';

/** Thin API wrapper for POST /api/biological-age/project. */
export const biologicalAgeApi = {
  async project(input: BiologicalAgeInput): Promise<BiologicalAgeResult> {
    const res = await apiClient.post<ApiEnvelope<BiologicalAgeResult>>('/biological-age/project', input);
    return res.data.data;
  },
};
