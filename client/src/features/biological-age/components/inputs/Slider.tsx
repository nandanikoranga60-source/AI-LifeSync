import { useId } from 'react';
import { cn } from '@/lib/cn';

export interface SliderProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  /** Trailing unit shown next to the live value, e.g. "h", "min". */
  unit?: string;
  /** Optional labels for the low/high ends of the track. */
  minLabel?: string;
  maxLabel?: string;
  error?: string;
  hint?: string;
  /** Format the live value badge (defaults to the raw number). */
  format?: (value: number) => string;
}

/**
 * Pure, controlled range slider with a live value badge and a filled track.
 * Fully keyboard-accessible via the native range input.
 */
export function Slider({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit,
  minLabel,
  maxLabel,
  error,
  hint,
  format,
}: SliderProps) {
  const id = useId();
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  const display = format ? format(value) : `${value}${unit ? ` ${unit}` : ''}`;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="block text-sm font-medium text-ink-700 dark:text-ink-200">{label}</label>
        <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-sm font-semibold text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">
          {display}
        </span>
      </div>
      <input
        id={id}
        type="range"
        className="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={display}
        aria-invalid={error ? true : undefined}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{
          background: `linear-gradient(to right, var(--color-brand-500) ${pct}%, var(--color-ink-200) ${pct}%)`,
        }}
      />
      {(minLabel || maxLabel) && (
        <div className="flex justify-between text-xs text-ink-400">
          <span>{minLabel}</span>
          <span>{maxLabel}</span>
        </div>
      )}
      {error ? (
        <p className={cn('text-sm text-danger')}>{error}</p>
      ) : hint ? (
        <p className="text-sm text-ink-500 dark:text-ink-400">{hint}</p>
      ) : null}
    </div>
  );
}
