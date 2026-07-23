import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  leftIcon?: ReactNode;
  /** Trailing text/unit, e.g. "cm", "kg". */
  suffix?: string;
  /** Keep the label for screen readers but hide it visually. */
  labelHidden?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, leftIcon, suffix, labelHidden, id, className, ...props }, ref) => {
    const autoId = useId();
    const inputId = id ?? autoId;
    const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;

    return (
      <div className="space-y-1.5">
        <label
          htmlFor={inputId}
          className={
            labelHidden
              ? 'sr-only'
              : 'block text-sm font-medium text-ink-700 dark:text-ink-200'
          }
        >
          {label}
        </label>
        <div className="relative">
          {leftIcon ? (
            <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-ink-400">
              {leftIcon}
            </span>
          ) : null}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={cn(
              'w-full rounded-xl border bg-white py-2.5 text-sm text-ink-900 shadow-sm transition',
              'placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-brand-500/40',
              'dark:bg-ink-950 dark:text-ink-100',
              leftIcon ? 'pl-10' : 'pl-3.5',
              suffix ? 'pr-12' : 'pr-3.5',
              error
                ? 'border-danger focus:ring-danger/30'
                : 'border-ink-300 focus:border-brand-500 dark:border-ink-700',
              className,
            )}
            {...props}
          />
          {suffix ? (
            <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-sm font-medium text-ink-400">
              {suffix}
            </span>
          ) : null}
        </div>
        {error ? (
          <p id={`${inputId}-error`} className="text-sm text-danger">
            {error}
          </p>
        ) : hint ? (
          <p id={`${inputId}-hint`} className="text-sm text-ink-500 dark:text-ink-400">
            {hint}
          </p>
        ) : null}
      </div>
    );
  },
);
Input.displayName = 'Input';
