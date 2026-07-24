import { CalendarRange } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import { SCENARIO_SERIES, seriesColor, toProjectionRows } from './series';
import type { BiologicalAgeResult } from '../../types';

/** Side-by-side milestone timeline for all three scenarios. */
export function ScenarioTimeline({ result }: { result: BiologicalAgeResult }) {
  const rows = toProjectionRows(result);

  return (
    <Card>
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
          <CalendarRange className="h-5 w-5" />
        </span>
        <div>
          <h3 className="font-semibold text-ink-900 dark:text-white">Health timeline</h3>
          <p className="text-sm text-ink-500 dark:text-ink-400">Projected biological age at each milestone.</p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        {SCENARIO_SERIES.map((s) => {
          const color = seriesColor(s.cssVar);
          const start = rows[0]![s.dataKey];
          const end = rows[rows.length - 1]![s.dataKey];
          const gain = Math.round((start - end) * 10) / 10; // positive = younger than today at +20
          return (
            <div key={s.key} className="rounded-2xl border border-ink-200/80 p-4 dark:border-ink-800">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full" style={{ background: color }} />
                <span className="text-sm font-semibold text-ink-900 dark:text-white">{s.shortLabel}</span>
              </div>
              <ul className="mt-3 space-y-2">
                {rows.map((r) => (
                  <li key={r.label} className="flex items-center justify-between text-sm">
                    <span className="text-ink-500 dark:text-ink-400">{r.label}</span>
                    <span className="font-semibold tabular-nums text-ink-900 dark:text-white">{r[s.dataKey]}</span>
                  </li>
                ))}
              </ul>
              <p
                className={cn(
                  'mt-3 rounded-lg px-2.5 py-1.5 text-center text-xs font-semibold',
                  gain > 0 ? 'bg-success/10 text-green-700 dark:text-green-300' : 'bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-300',
                )}
              >
                {gain > 0 ? `${gain} yrs younger vs today at +20` : `+${Math.abs(gain)} yrs older at +20`}
              </p>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
