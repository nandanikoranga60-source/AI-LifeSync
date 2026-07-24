import { CheckCircle2, Lightbulb } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import { signedYears } from '../../utils/format';
import type { BiologicalAgeResult, RecommendationItem } from '../../types';

const PRIORITY_STYLE: Record<RecommendationItem['priority'], string> = {
  high: 'bg-danger/10 text-danger',
  medium: 'bg-warning/15 text-amber-700 dark:text-amber-300',
  low: 'bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-300',
};

/** Personalized recommendations, each with its estimated biological-age impact. */
export function RecommendationList({ result }: { result: BiologicalAgeResult }) {
  const recs = result.recommendations;

  return (
    <Card>
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
          <Lightbulb className="h-5 w-5" />
        </span>
        <div>
          <h3 className="font-semibold text-ink-900 dark:text-white">AI recommendations</h3>
          <p className="text-sm text-ink-500 dark:text-ink-400">Highest-impact changes first, with the years they could shave off.</p>
        </div>
      </div>

      {recs.length === 0 ? (
        <div className="mt-5 flex items-center gap-3 rounded-xl bg-success/10 px-4 py-3 text-sm text-green-700 dark:text-green-300">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          You’re already following the key habits — maintain your routine and re-check periodically.
        </div>
      ) : (
        <ol className="mt-5 space-y-3">
          {recs.map((r, i) => (
            <li key={r.title} className="flex items-start gap-3 rounded-2xl border border-ink-200/80 p-4 dark:border-ink-800">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-500 text-sm font-bold text-white">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-ink-900 dark:text-white">{r.title}</p>
                  <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold capitalize', PRIORITY_STYLE[r.priority])}>{r.priority}</span>
                </div>
                <p className="mt-0.5 text-sm text-ink-500 dark:text-ink-400">{r.detail}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-lg font-bold text-success">{signedYears(r.estimatedGain)}</p>
                <p className="text-[11px] text-ink-400">bio age</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
