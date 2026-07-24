import { useMutation } from '@tanstack/react-query';
import { toApiError, type ApiError } from '@/services/api-client';
import { biologicalAgeApi } from '../api/biologicalAgeApi';
import type { BiologicalAgeInput, BiologicalAgeResult } from '../types';

/**
 * Submits the assessment to the backend — the source of truth after submission.
 * Exposes React Query mutation state (loading / error / data) plus a normalized
 * error for the UI, and supports retry via `mutate` again.
 */
export function useProjectBiologicalAge() {
  const mutation = useMutation<BiologicalAgeResult, unknown, BiologicalAgeInput>({
    mutationFn: (input) => biologicalAgeApi.project(input),
  });

  const error: ApiError | null = mutation.error ? toApiError(mutation.error) : null;

  return {
    project: mutation.mutate,
    projectAsync: mutation.mutateAsync,
    reset: mutation.reset,
    result: mutation.data ?? null,
    isPending: mutation.isPending,
    isError: mutation.isError,
    isSuccess: mutation.isSuccess,
    error,
  };
}
