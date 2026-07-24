import { useEffect, useRef } from 'react';
import type { UseFormWatch } from 'react-hook-form';
import { AUTOSAVE_KEY } from '../constants';
import type { AssessmentFormValues } from '../schemas/assessment.schema';

/** Read any saved draft (best-effort — bad JSON is ignored). */
export function loadDraft(): Partial<AssessmentFormValues> | null {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    return raw ? (JSON.parse(raw) as Partial<AssessmentFormValues>) : null;
  } catch {
    return null;
  }
}

export function clearDraft(): void {
  try {
    localStorage.removeItem(AUTOSAVE_KEY);
  } catch {
    /* ignore quota/availability errors */
  }
}

function saveDraft(values: Partial<AssessmentFormValues>): void {
  try {
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(values));
  } catch {
    /* ignore */
  }
}

/**
 * Persists form values to localStorage as the user edits (debounced), so
 * progress survives navigation and refreshes. Returns nothing — restoration is
 * done once via loadDraft() when building the form's defaultValues.
 */
export function useAutoSaveDraft(watch: UseFormWatch<AssessmentFormValues>, delay = 400): void {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const subscription = watch((values) => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => saveDraft(values as Partial<AssessmentFormValues>), delay);
    });
    return () => {
      subscription.unsubscribe();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [watch, delay]);
}
