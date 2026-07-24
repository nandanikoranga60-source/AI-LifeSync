import { cn } from '@/lib/cn';
import { bmiCategory, bmiTone } from '../utils/bmi';

const TONE_CLASS: Record<ReturnType<typeof bmiTone>, string> = {
  neutral: 'bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-300',
  success: 'bg-success/15 text-green-700 dark:text-green-300',
  warning: 'bg-warning/15 text-amber-700 dark:text-amber-300',
  danger: 'bg-danger/15 text-danger',
};

/** Live BMI badge — recomputes instantly as height/weight change. */
export function BmiIndicator({ bmi }: { bmi: number }) {
  const tone = bmiTone(bmi);
  return (
    <div className="text-right">
      <p className="text-xs font-medium text-ink-400">BMI</p>
      <p className="text-2xl font-bold leading-tight text-ink-900 dark:text-white">{bmi > 0 ? bmi : '—'}</p>
      <span className={cn('mt-0.5 inline-block rounded-full px-2 py-0.5 text-xs font-semibold capitalize', TONE_CLASS[tone])}>
        {bmiCategory(bmi)}
      </span>
    </div>
  );
}
