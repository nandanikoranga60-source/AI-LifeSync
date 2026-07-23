import { motion } from 'framer-motion';
import { ArrowLeft, Check, BookOpenText } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { GUIDE, GUIDE_FALLBACK } from './guide-content';
import type { FactorContribution, WellnessAgeResult as Result } from './types';

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } };

/** Sort aging factors first (most urgent), then neutral, then protective. */
function priority(f: FactorContribution): number {
  return -f.deltaYears;
}

function ImpactBadge({ f }: { f: FactorContribution }) {
  if (f.impact === 'protective') {
    return (
      <span className="shrink-0 rounded-full bg-success/15 px-2.5 py-1 text-xs font-bold text-success">
        {f.deltaYears} {Math.abs(f.deltaYears) === 1 ? 'year' : 'years'} · helping
      </span>
    );
  }
  if (f.impact === 'aging') {
    return (
      <span className="shrink-0 rounded-full bg-danger/15 px-2.5 py-1 text-xs font-bold text-danger">
        +{f.deltaYears} {f.deltaYears === 1 ? 'year' : 'years'} · to improve
      </span>
    );
  }
  return (
    <span className="shrink-0 rounded-full bg-ink-100 px-2.5 py-1 text-xs font-bold text-ink-500 dark:bg-ink-800 dark:text-ink-300">
      neutral
    </span>
  );
}

export function WellnessGuide({ result, onBack }: { result: Result; onBack: () => void }) {
  const factors = [...result.factors].sort((a, b) => priority(a) - priority(b));
  const toImprove = result.factors.filter((f) => f.impact === 'aging').length;

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-5">
      <div className="flex items-center justify-between">
        <Button variant="outline" size="sm" onClick={onBack} leftIcon={<ArrowLeft className="h-4 w-4" />}>
          Back to results
        </Button>
        <span className="text-sm font-medium text-ink-500 dark:text-ink-400">Your guide</span>
      </div>

      {/* Intro */}
      <motion.div variants={item}>
        <Card glow>
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
              <BookOpenText className="h-6 w-6" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-ink-900 dark:text-white">Your personalized health guide</h2>
              <p className="text-sm text-ink-500 dark:text-ink-400">
                Why each factor affects your wellness age of {result.wellnessAge}, and what to do about it.
              </p>
            </div>
          </div>
          <p className="mt-4 text-sm text-ink-600 dark:text-ink-300">{result.summary}</p>
          {toImprove > 0 ? (
            <p className="mt-2 text-sm text-ink-600 dark:text-ink-300">
              You have <span className="font-semibold text-ink-900 dark:text-white">{toImprove}</span> area
              {toImprove === 1 ? '' : 's'} with room to improve. They’re listed first below, ordered by impact.
            </p>
          ) : null}
        </Card>
      </motion.div>

      {/* Per-factor guide */}
      {factors.map((f) => {
        const entry = GUIDE[f.factor] ?? GUIDE_FALLBACK;
        const Icon = entry.icon;
        return (
          <motion.div key={f.factor} variants={item}>
            <Card>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      'grid h-10 w-10 shrink-0 place-items-center rounded-xl',
                      f.impact === 'aging'
                        ? 'bg-danger/10 text-danger'
                        : f.impact === 'protective'
                          ? 'bg-success/10 text-success'
                          : 'bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-300',
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-semibold text-ink-900 dark:text-white">{f.factor}</h3>
                    <p className="text-xs text-ink-500 dark:text-ink-400">{f.detail}</p>
                  </div>
                </div>
                <ImpactBadge f={f} />
              </div>

              <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-500 dark:text-ink-400">
                  Why this matters
                </p>
                <p className="mt-1 text-sm text-ink-700 dark:text-ink-200">{entry.why}</p>
              </div>

              <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-500 dark:text-ink-400">
                  What to do
                </p>
                <ul className="mt-2 space-y-2">
                  {entry.whatToDo.map((tip) => (
                    <li key={tip} className="flex items-start gap-2 text-sm text-ink-700 dark:text-ink-200">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
                      {tip}
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          </motion.div>
        );
      })}

      <motion.p variants={item} className="px-1 text-xs text-ink-500 dark:text-ink-400">
        {result.disclaimer}
      </motion.p>

      <motion.div variants={item} className="flex justify-center pb-4">
        <Button variant="outline" onClick={onBack} leftIcon={<ArrowLeft className="h-4 w-4" />}>
          Back to results
        </Button>
      </motion.div>
    </motion.div>
  );
}
