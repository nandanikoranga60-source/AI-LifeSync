import { motion } from 'framer-motion';
import { Activity, CalendarDays, HeartPulse, Info, TrendingDown, TrendingUp } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { cn } from '@/lib/cn';
import type { LabBiologicalAgeResult } from '../types';

const BAND_COPY: Record<LabBiologicalAgeResult['band'], { title: string; tone: string }> = {
  younger: {
    title: 'Biologically younger than your age',
    tone: 'text-green-700 dark:text-green-300',
  },
  on_track: {
    title: 'On track for your age',
    tone: 'text-ink-700 dark:text-ink-200',
  },
  older: {
    title: 'Biologically older than your age',
    tone: 'text-danger',
  },
};

/** Format a probability as a percentage, keeping small risks legible. */
function formatRisk(p: number): string {
  const pct = p * 100;
  if (pct < 0.1) return '<0.1%';
  return `${pct.toFixed(pct < 10 ? 1 : 0)}%`;
}

function formatYears(delta: number): string {
  const rounded = Math.abs(delta).toFixed(1);
  if (Math.abs(delta) < 0.05) return 'same as your age';
  return delta > 0 ? `${rounded} years older` : `${rounded} years younger`;
}

export function LabResultPanel({ result }: { result: LabBiologicalAgeResult }) {
  const band = BAND_COPY[result.band];
  const horizonYears = Math.round(result.horizonMonths / 12);
  const vsCohort = result.mortalityRisk - result.cohortRiskAtAge;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-5"
    >
      <Card glow className="text-center">
        <p className="text-sm font-medium text-ink-500 dark:text-ink-400">
          Lab-Based Biological Age
        </p>
        <p className="mt-2 text-6xl font-bold tracking-tight text-ink-900 dark:text-white">
          {result.biologicalAge.toFixed(1)}
        </p>
        <p className={cn('mt-2 text-sm font-semibold', band.tone)}>{band.title}</p>
        <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">
          {formatYears(result.ageDelta)} than your chronological age of{' '}
          {result.chronologicalAge.toFixed(0)}.
        </p>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Biological age"
          value={result.biologicalAge.toFixed(1)}
          unit="yrs"
          icon={Activity}
          tone="brand"
        />
        <StatCard
          label="Chronological age"
          value={result.chronologicalAge.toFixed(0)}
          unit="yrs"
          icon={CalendarDays}
          tone="neutral"
        />
        <StatCard
          label="Age gap"
          value={`${result.ageDelta > 0 ? '+' : ''}${result.ageDelta.toFixed(1)}`}
          unit="yrs"
          icon={result.ageDelta > 0 ? TrendingUp : TrendingDown}
          tone={result.ageDelta > 0 ? 'accent' : 'secondary'}
          delta={result.ageDelta > 0 ? 'older' : result.ageDelta < 0 ? 'younger' : 'on track'}
          deltaTrend={result.ageDelta > 0 ? 'down' : 'up'}
        />
        <StatCard
          label={`${horizonYears}-year mortality risk`}
          value={formatRisk(result.mortalityRisk)}
          icon={HeartPulse}
          tone={result.mortalityRisk > result.cohortRiskAtAge ? 'accent' : 'secondary'}
          sublabel={`Average at your age: ${formatRisk(result.cohortRiskAtAge)}`}
        />
      </div>

      <Card>
        <h3 className="text-sm font-semibold text-ink-900 dark:text-white">
          What this number means
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-ink-600 dark:text-ink-300">
          The model estimates a{' '}
          <strong className="text-ink-900 dark:text-white">{formatRisk(result.mortalityRisk)}</strong>{' '}
          probability of all-cause mortality within {horizonYears} years, against{' '}
          <strong className="text-ink-900 dark:text-white">
            {formatRisk(result.cohortRiskAtAge)}
          </strong>{' '}
          for the average person your age — {vsCohort > 0 ? 'higher' : 'lower'} than typical. Your
          biological age is the age at which that level of risk would be normal.
        </p>
      </Card>

      <ImputedNotice imputed={result.imputedFeatures} />

      <p className="text-center text-xs text-ink-400">
        Model trained {new Date(result.modelTrainedAt).toLocaleDateString()} on NHANES mortality
        follow-up data. Educational estimate — not a diagnosis.
      </p>
    </motion.div>
  );
}

/**
 * Transparency panel: which biomarkers the user did not supply, and were
 * therefore filled with the population median. This materially affects how much
 * weight to put on the result, so it is stated plainly rather than buried.
 */
function ImputedNotice({ imputed }: { imputed: string[] }) {
  if (imputed.length === 0) {
    return (
      <Card>
        <p className="flex items-start gap-2 text-sm text-ink-600 dark:text-ink-300">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
          <span>
            You supplied every biomarker the model uses — nothing was estimated on your behalf.
          </span>
        </p>
      </Card>
    );
  }

  return (
    <Card>
      <p className="flex items-start gap-2 text-sm text-ink-600 dark:text-ink-300">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
        <span>
          <strong className="text-ink-900 dark:text-white">
            {imputed.length} value{imputed.length === 1 ? '' : 's'} filled with the population
            median.
          </strong>{' '}
          You didn’t provide these, so the model substituted a typical value. Adding your real
          numbers will make the estimate more accurate.
        </span>
      </p>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {imputed.map((name) => (
          <li
            key={name}
            className="rounded-full bg-ink-100 px-2.5 py-1 text-xs font-medium text-ink-600 dark:bg-ink-800 dark:text-ink-300"
          >
            {name}
          </li>
        ))}
      </ul>
    </Card>
  );
}
