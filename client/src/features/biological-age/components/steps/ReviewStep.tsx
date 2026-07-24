import { useMemo } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { ClipboardCheck, Zap } from 'lucide-react';
import { cn } from '@/lib/cn';
import { FormCard } from '../FormCard';
import { useLiveProjection } from '../../hooks/useLiveProjection';
import { computeBmi, bmiCategory } from '../../utils/bmi';
import { signedYears, titleCase } from '../../utils/format';
import type { AssessmentFormValues } from '../../schemas/assessment.schema';

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-ink-100 py-1.5 text-sm last:border-0 dark:border-ink-800">
      <span className="text-ink-500 dark:text-ink-400">{label}</span>
      <span className="font-medium text-ink-900 dark:text-ink-100">{value}</span>
    </div>
  );
}

/** Step 4 — Review entries + an instant, client-side "what-if" preview. */
export function ReviewStep() {
  const { control } = useFormContext<AssessmentFormValues>();
  const values = useWatch({ control }) as AssessmentFormValues;
  const preview = useLiveProjection(values);

  const bmi = useMemo(() => computeBmi(Number(values.heightCm) || 0, Number(values.weightKg) || 0), [values.heightCm, values.weightKg]);

  const scenarios = preview
    ? ([
        ['Current', preview.scenarios.currentLifestyle],
        ['Improved', preview.scenarios.improvedLifestyle],
        ['Optimized', preview.scenarios.optimizedLifestyle],
      ] as const)
    : [];

  return (
    <FormCard title="Review & submit" description="Check your answers — the preview updates live as you edit." icon={ClipboardCheck}>
      {/* Live preview from the isolated client engine */}
      {preview ? (
        <div className="rounded-2xl border border-brand-200/60 bg-brand-50/60 p-4 dark:border-brand-400/20 dark:bg-brand-900/20">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-brand-600 dark:text-brand-300">
            <Zap className="h-3.5 w-3.5" /> Instant preview
          </div>
          <div className="mt-3 flex flex-wrap items-end gap-x-8 gap-y-3">
            <div>
              <p className="text-xs text-ink-500 dark:text-ink-400">Biological age</p>
              <p className="text-3xl font-bold text-ink-900 dark:text-white">{preview.currentBiologicalAge}</p>
            </div>
            <div>
              <p className="text-xs text-ink-500 dark:text-ink-400">vs actual</p>
              <p className={cn('text-lg font-semibold', preview.difference > 0 ? 'text-danger' : 'text-success')}>
                {signedYears(preview.difference)}
              </p>
            </div>
            <div>
              <p className="text-xs text-ink-500 dark:text-ink-400">Health score</p>
              <p className="text-lg font-semibold text-ink-900 dark:text-white">{preview.healthScore}/100</p>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[26rem] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-400">
                  <th className="pb-1 font-medium">Scenario</th>
                  <th className="pb-1 text-right font-medium">+5 yrs</th>
                  <th className="pb-1 text-right font-medium">+10 yrs</th>
                  <th className="pb-1 text-right font-medium">+20 yrs</th>
                </tr>
              </thead>
              <tbody>
                {scenarios.map(([label, s]) => (
                  <tr key={label} className="border-t border-brand-200/40 dark:border-brand-400/10">
                    <td className="py-1.5 font-medium text-ink-700 dark:text-ink-200">{label}</td>
                    <td className="py-1.5 text-right tabular-nums text-ink-900 dark:text-ink-100">{s.fiveYears}</td>
                    <td className="py-1.5 text-right tabular-nums text-ink-900 dark:text-ink-100">{s.tenYears}</td>
                    <td className="py-1.5 text-right tabular-nums text-ink-900 dark:text-ink-100">{s.twentyYears}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-ink-400">
            Preview is computed locally for instant feedback. Submitting recalculates on the server — the source of truth.
          </p>
        </div>
      ) : (
        <p className="rounded-xl bg-ink-100 px-4 py-3 text-sm text-ink-500 dark:bg-ink-800 dark:text-ink-300">
          Fill in the earlier steps to see your live preview.
        </p>
      )}

      {/* Summary of answers */}
      <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-400">Personal</p>
          <Row label="Age" value={`${values.actualAge ?? '—'} yrs`} />
          <Row label="Gender" value={titleCase(String(values.gender ?? '—'))} />
          <Row label="Height / Weight" value={`${values.heightCm ?? '—'} cm · ${values.weightKg ?? '—'} kg`} />
          <Row label="BMI" value={bmi > 0 ? `${bmi} · ${bmiCategory(bmi)}` : '—'} />
        </div>
        <div>
          <p className="mb-1 mt-3 text-xs font-semibold uppercase tracking-wide text-ink-400 sm:mt-0">Lifestyle</p>
          <Row label="Sleep" value={`${values.sleepHours ?? '—'} h · ${titleCase(String(values.sleepQuality ?? '—'))}`} />
          <Row label="Exercise / Steps" value={`${values.exerciseMinutes ?? '—'} min · ${Number(values.stepsPerDay ?? 0).toLocaleString('en-US')}`} />
          <Row label="Diet / Activity" value={`${titleCase(String(values.dietQuality ?? '—'))} · ${titleCase(String(values.activityLevel ?? '—'))}`} />
          <Row label="Smoking / Alcohol" value={`${titleCase(String(values.smoking ?? '—'))} · ${titleCase(String(values.alcohol ?? '—'))}`} />
        </div>
      </div>
    </FormCard>
  );
}
