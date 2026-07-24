import { useCallback, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { DEFAULT_VALUES, STEP_FIELDS, WIZARD_STEPS } from '../constants';
import {
  assessmentSchema,
  type AssessmentFormValues,
  type AssessmentParsed,
} from '../schemas/assessment.schema';
import { loadDraft, useAutoSaveDraft } from './useAutoSaveDraft';
import type { WizardStepId } from '../types';

/**
 * Orchestrates the multi-step assessment: a single React Hook Form instance,
 * step navigation with per-step validation, draft auto-save/restore, and a
 * typed onValid submit handler that receives the parsed (API-ready) values.
 */
export function useAssessmentForm(onValid: (values: AssessmentParsed) => void) {
  const form = useForm<AssessmentFormValues, unknown, AssessmentParsed>({
    resolver: zodResolver(assessmentSchema),
    mode: 'onChange',
    defaultValues: { ...DEFAULT_VALUES, ...(loadDraft() ?? {}) } as AssessmentFormValues,
  });

  useAutoSaveDraft(form.watch);

  const [stepIndex, setStepIndex] = useState(0);
  const step = WIZARD_STEPS[stepIndex]!;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === WIZARD_STEPS.length - 1;

  const validateStep = useCallback(
    (id: WizardStepId) => form.trigger(STEP_FIELDS[id] as (keyof AssessmentFormValues)[]),
    [form],
  );

  const goNext = useCallback(async () => {
    if (isLast) return;
    const valid = await validateStep(step.id);
    if (valid) setStepIndex((i) => Math.min(i + 1, WIZARD_STEPS.length - 1));
  }, [isLast, validateStep, step.id]);

  const goPrev = useCallback(() => setStepIndex((i) => Math.max(i - 1, 0)), []);

  const goToStep = useCallback((index: number) => {
    setStepIndex((current) => (index <= current ? index : current)); // only jump back freely
  }, []);

  const submit = useMemo(() => form.handleSubmit(onValid), [form, onValid]);

  return { form, step, stepIndex, isFirst, isLast, goNext, goPrev, goToStep, submit };
}
