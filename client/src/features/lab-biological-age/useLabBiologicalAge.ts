import { useMutation } from '@tanstack/react-query';
import { toApiError, type ApiError } from '@/services/api-client';
import { labBiologicalAgeApi } from './api';
import type { LabBiologicalAgeInput, LabBiologicalAgeResult } from './types';

/**
 * Submits lab values to the Random-Forest model via the backend.
 *
 * Unlike the lifestyle projection there is no local fallback — if the model
 * service is down the request fails and the UI says so, rather than quietly
 * substituting a different kind of estimate.
 */
export function useLabBiologicalAge() {
  const mutation = useMutation<LabBiologicalAgeResult, unknown, LabBiologicalAgeInput>({
    mutationFn: (input) => labBiologicalAgeApi.estimate(input),
  });

  const error: ApiError | null = mutation.error ? toApiError(mutation.error) : null;

  return {
    estimate: mutation.mutate,
    reset: mutation.reset,
    result: mutation.data ?? null,
    isPending: mutation.isPending,
    isError: mutation.isError,
    error,
  };
}
