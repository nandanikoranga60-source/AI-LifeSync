import type { LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/cn';

type Tone = 'brand' | 'secondary' | 'accent' | 'neutral';

const toneChip: Record<Tone, string> = {
  brand: 'bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300',
  secondary: 'bg-secondary-50 text-secondary-600 dark:bg-secondary-700/30 dark:text-secondary-300',
  accent: 'bg-accent-50 text-accent-600 dark:bg-accent-700/30 dark:text-accent-300',
  neutral: 'bg-ink-100 text-ink-600 dark:bg-ink-800 dark:text-ink-300',
};

interface StatCardProps {
  label: string;
  value: string | number;
  unit?: string;
  icon: LucideIcon;
  tone?: Tone;
  /** e.g. "+12%" or "-3 yrs". */
  delta?: string;
  deltaTrend?: 'up' | 'down' | 'neutral';
  sublabel?: string;
}

/** Compact metric tile for dashboards. */
export function StatCard({
  label,
  value,
  unit,
  icon: Icon,
  tone = 'brand',
  delta,
  deltaTrend = 'neutral',
  sublabel,
}: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="rounded-2xl border border-ink-200/80 bg-white p-5 shadow-[var(--shadow-soft)] dark:border-ink-800 dark:bg-ink-900"
    >
      <div className="flex items-center justify-between">
        <span className={cn('grid h-10 w-10 place-items-center rounded-xl', toneChip[tone])}>
          <Icon className="h-5 w-5" />
        </span>
        {delta ? (
          <span
            className={cn(
              'rounded-full px-2 py-0.5 text-xs font-semibold',
              deltaTrend === 'up' && 'bg-success/15 text-green-700 dark:text-green-300',
              deltaTrend === 'down' && 'bg-danger/15 text-danger',
              deltaTrend === 'neutral' && 'bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-300',
            )}
          >
            {delta}
          </span>
        ) : null}
      </div>
      <p className="mt-4 text-sm font-medium text-ink-500 dark:text-ink-400">{label}</p>
      <p className="mt-0.5 flex items-baseline gap-1">
        <span className="text-2xl font-bold text-ink-900 dark:text-white">{value}</span>
        {unit ? <span className="text-sm font-medium text-ink-400">{unit}</span> : null}
      </p>
      {sublabel ? <p className="mt-1 text-xs text-ink-400">{sublabel}</p> : null}
    </motion.div>
  );
}
