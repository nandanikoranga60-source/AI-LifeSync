import { motion } from 'framer-motion';
import { CalendarClock, HeartPulse, TrendingDown, TrendingUp } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { cn } from '@/lib/cn';
import { signedYears } from '../../utils/format';
import type { BiologicalAgeResult } from '../../types';

/** Headline card: chronological vs biological age, the gap, and health score. */
export function BiologicalAgeCard({ result }: { result: BiologicalAgeResult }) {
  const older = result.difference > 0;
  const same = Math.abs(result.difference) < 0.1;

  return (
    <Card glow>
      <div className="grid items-center gap-6 sm:grid-cols-[1fr_auto]">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-ink-500 dark:text-ink-400">
            <HeartPulse className="h-4 w-4 text-brand-500" /> Your biological age today
          </div>

          <div className="mt-2 flex items-end gap-4">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
              <AnimatedNumber
                value={result.currentBiologicalAge}
                decimals={1}
                className="text-6xl font-bold tracking-tight text-ink-900 dark:text-white"
              />
              <span className="ml-1 text-lg font-medium text-ink-400">yrs</span>
            </motion.div>

            <div
              className={cn(
                'mb-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-semibold',
                same && 'bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-300',
                older && !same && 'bg-danger/15 text-danger',
                !older && !same && 'bg-success/15 text-green-700 dark:text-green-300',
              )}
            >
              {!same && (older ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />)}
              {same ? 'On par' : signedYears(result.difference)}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <span className="inline-flex items-center gap-1.5 text-ink-600 dark:text-ink-300">
              <CalendarClock className="h-4 w-4 text-ink-400" />
              Chronological age <strong className="text-ink-900 dark:text-white">{result.chronologicalAge}</strong>
            </span>
            <span className="text-ink-600 dark:text-ink-300">
              BMI <strong className="text-ink-900 dark:text-white">{result.bmi}</strong>{' '}
              <span className="capitalize text-ink-400">· {result.bmiCategory}</span>
            </span>
          </div>

          <p className="mt-3 max-w-md text-sm text-ink-500 dark:text-ink-400">
            {older
              ? 'Your habits suggest your body is ageing faster than the calendar — the good news is how much of that is reversible.'
              : same
                ? 'Your biological age tracks your actual age. Small tweaks can pull it younger.'
                : 'Your habits are paying off — your body is ageing slower than the calendar.'}
          </p>
        </div>

        <div className="flex flex-col items-center justify-self-center sm:justify-self-end">
          <ProgressRing value={result.healthScore} size={132} stroke={11}>
            <div>
              <div className="text-3xl font-bold text-ink-900 dark:text-white">{result.healthScore}</div>
              <div className="text-xs font-medium text-ink-400">Health score</div>
            </div>
          </ProgressRing>
          <p className="mt-2 text-xs text-ink-400">out of 100</p>
        </div>
      </div>
    </Card>
  );
}
