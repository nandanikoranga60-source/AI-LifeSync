import { forwardRef, useId, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: SelectOption[];
  error?: string;
  hint?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, options, error, hint, id, className, ...props }, ref) => {
    const autoId = useId();
    const selectId = id ?? autoId;
    return (
      <div className="space-y-1.5">
        <label htmlFor={selectId} className="block text-sm font-medium text-ink-700 dark:text-ink-200">
          {label}
        </label>
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            aria-invalid={error ? true : undefined}
            className={cn(
              'w-full cursor-pointer appearance-none rounded-xl border bg-white py-2.5 pl-3.5 pr-10 text-sm text-ink-900 shadow-sm transition',
              'focus:outline-none focus:ring-2 focus:ring-brand-500/40 dark:bg-ink-950 dark:text-ink-100',
              error ? 'border-danger' : 'border-ink-300 focus:border-brand-500 dark:border-ink-700',
              className,
            )}
            {...props}
          >
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {/* Dropdown affordance so it's clear the field has selectable options. */}
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        </div>
        {error ? (
          <p className="text-sm text-danger">{error}</p>
        ) : hint ? (
          <p className="text-sm text-ink-500 dark:text-ink-400">{hint}</p>
        ) : null}
      </div>
    );
  },
);
Select.displayName = 'Select';
