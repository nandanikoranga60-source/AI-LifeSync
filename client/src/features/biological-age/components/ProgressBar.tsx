import { cn } from '@/lib/cn';

export interface ProgressBarProps {
  /** 0–100. */
  value: number;
  label?: string;
  showValue?: boolean;
  className?: string;
}

/** Accessible progress bar with an animated fill. Reusable across the feature. */
export function ProgressBar({ value, label, showValue = false, className }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className={className}>
      {(label || showValue) && (
        <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-ink-500 dark:text-ink-400">
          {label ? <span>{label}</span> : <span />}
          {showValue ? <span>{clamped}%</span> : null}
        </div>
      )}
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-ink-200 dark:bg-ink-800"
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? 'Progress'}
      >
        <div
          className={cn('h-full rounded-full bg-gradient-to-r from-brand-500 to-secondary-500 transition-[width] duration-500 ease-out')}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
