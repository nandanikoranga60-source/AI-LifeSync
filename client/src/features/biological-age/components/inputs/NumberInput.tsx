import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface NumberInputProps {
  label: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  onBlur?: () => void;
  error?: string;
  hint?: string;
  suffix?: string;
  leftIcon?: ReactNode;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  labelHidden?: boolean;
  inputMode?: 'numeric' | 'decimal';
}

/**
 * Pure, controlled numeric input. Emits a `number` (or `undefined` when cleared)
 * — never a string — so callers and validation stay strongly typed. RHF-agnostic:
 * wire it via <Controller/> or any value/onChange owner.
 */
export function NumberInput({
  label,
  value,
  onChange,
  onBlur,
  error,
  hint,
  suffix,
  leftIcon,
  min,
  max,
  step,
  placeholder,
  labelHidden,
  inputMode = 'decimal',
}: NumberInputProps) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={labelHidden ? 'sr-only' : 'block text-sm font-medium text-ink-700 dark:text-ink-200'}>
        {label}
      </label>
      <div className="relative">
        {leftIcon ? (
          <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-ink-400">{leftIcon}</span>
        ) : null}
        <input
          id={id}
          type="number"
          inputMode={inputMode}
          value={value ?? ''}
          min={min}
          max={max}
          step={step}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(e) => {
            const v = e.target.value;
            onChange(v === '' ? undefined : Number(v));
          }}
          onBlur={onBlur}
          className={cn(
            'w-full rounded-xl border bg-white py-2.5 text-sm text-ink-900 shadow-sm transition',
            'placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-brand-500/40',
            'dark:bg-ink-950 dark:text-ink-100',
            leftIcon ? 'pl-10' : 'pl-3.5',
            suffix ? 'pr-12' : 'pr-3.5',
            error ? 'border-danger focus:ring-danger/30' : 'border-ink-300 focus:border-brand-500 dark:border-ink-700',
          )}
        />
        {suffix ? (
          <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-sm font-medium text-ink-400">{suffix}</span>
        ) : null}
      </div>
      {error ? (
        <p id={`${id}-error`} className="text-sm text-danger">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-ink-500 dark:text-ink-400">{hint}</p>
      ) : null}
    </div>
  );
}
