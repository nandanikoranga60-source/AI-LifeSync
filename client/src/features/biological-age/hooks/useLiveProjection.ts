import { useMemo } from 'react';
import { assessmentSchema } from '../schemas/assessment.schema';
import { runLocalProjection } from '../engine';
import type { BiologicalAgeResult, ProjectionSource } from '../types';

/**
 * Live "what-if" projection from the current (possibly incomplete) form values.
 *
 * Runs entirely client-side via the isolated engine, so previews update
 * instantly while editing. Returns null until the values form a valid input.
 * The `source` is injectable and defaults to the local engine — pass an
 * API-backed source to make previews server-driven with no other change.
 */
export function useLiveProjection(
  values: unknown,
  source: ProjectionSource = runLocalProjection,
): BiologicalAgeResult | null {
  // Serialize so memo only recomputes on real value changes.
  const key = useMemo(() => JSON.stringify(values ?? null), [values]);

  return useMemo(() => {
    const parsed = assessmentSchema.safeParse(values);
    if (!parsed.success) return null;
    try {
      return source(parsed.data);
    } catch {
      return null;
    }
    // `values` is intentionally read through the memoized `key` (its serialization).
  }, [key, source, values]);
}
