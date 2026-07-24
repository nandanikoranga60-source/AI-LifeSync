import { BarChart3 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import { signedYears } from '../../utils/format';
import type { BiologicalAgeResult, Driver } from '../../types';

/**
 * Diverging horizontal bars: each factor's signed contribution to biological
 * age. Protective factors (negative) extend left in green; ageing factors
 * (positive) extend right in red. Zero-anchored so direction is unmistakable —
 * colour is backed by the signed value + side, never colour-alone.
 */
export function ImpactBreakdown({ result }: { result: BiologicalAgeResult }) {
  const drivers: Driver[] = result.drivers;
  if (!drivers.length) {
    return (
      <Card>
        <Header />
        <p className="mt-4 rounded-xl bg-success/10 px-4 py-3 text-sm text-green-700 dark:text-green-300">
          No significant ageing factors — your habits are well balanced.
        </p>
      </Card>
    );
  }

  const maxAbs = Math.max(...drivers.map((d) => Math.abs(d.impact)), 1);

  return (
    <Card>
      <Header />
      <div className="mt-5 space-y-3">
        {drivers.map((d) => {
          const aging = d.impact >= 0;
          const widthPct = (Math.abs(d.impact) / maxAbs) * 50; // half-track max
          return (
            <div key={d.factor} className="grid grid-cols-[7.5rem_1fr_3.5rem] items-center gap-3 sm:grid-cols-[9rem_1fr_4rem]">
              <span className="truncate text-sm font-medium text-ink-700 dark:text-ink-200" title={`${d.factor} · ${d.detail}`}>
                {d.factor}
              </span>
              {/* Zero-anchored diverging track */}
              <div className="relative h-6" role="img" aria-label={`${d.factor}: ${signedYears(d.impact)}`}>
                <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-ink-200 dark:bg-ink-700" />
                <div
                  className={cn(
                    'absolute top-1/2 h-3.5 -translate-y-1/2 rounded-md',
                    aging ? 'left-1/2 bg-danger/80' : 'right-1/2 bg-success/80',
                  )}
                  style={{ width: `${widthPct}%` }}
                />
              </div>
              <span className={cn('text-right text-sm font-semibold tabular-nums', aging ? 'text-danger' : 'text-green-600 dark:text-green-400')}>
                {signedYears(d.impact)}
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex items-center justify-center gap-6 text-xs text-ink-400">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-success/80" /> Protective</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-danger/80" /> Ageing</span>
      </div>
    </Card>
  );
}

function Header() {
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
        <BarChart3 className="h-5 w-5" />
      </span>
      <div>
        <h3 className="font-semibold text-ink-900 dark:text-white">Health impact breakdown</h3>
        <p className="text-sm text-ink-500 dark:text-ink-400">What’s adding to — and subtracting from — your biological age.</p>
      </div>
    </div>
  );
}
