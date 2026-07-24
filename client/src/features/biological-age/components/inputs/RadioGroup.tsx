import { useId } from 'react';
import { cn } from '@/lib/cn';

export interface RadioOption {
  value: string;
  label: string;
  description?: string;
}

export interface RadioGroupProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly RadioOption[];
  error?: string;
  hint?: string;
  columns?: 2 | 3 | 4;
}

/**
 * Accessible single-select as a chip grid. Uses a native radiogroup (real
 * <input type="radio"> under the hood) so keyboard and screen-reader behaviour
 * come for free; the visible chip is the styled label.
 */
export function RadioGroup({ label, value, onChange, options, error, hint, columns = 2 }: RadioGroupProps) {
  const name = useId();
  const colClass = { 2: 'grid-cols-2', 3: 'grid-cols-2 sm:grid-cols-3', 4: 'grid-cols-2 sm:grid-cols-4' }[columns];

  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 block text-sm font-medium text-ink-700 dark:text-ink-200">{label}</legend>
      <div className={cn('grid gap-2.5', colClass)}>
        {options.map((o) => {
          const checked = value === o.value;
          return (
            <label
              key={o.value}
              className={cn(
                'flex cursor-pointer flex-col rounded-xl border px-3.5 py-3 text-sm transition-all',
                'focus-within:ring-2 focus-within:ring-brand-500/40',
                checked
                  ? 'border-brand-500 bg-brand-50 text-brand-700 shadow-sm dark:border-brand-400/60 dark:bg-brand-900/30 dark:text-brand-200'
                  : 'border-ink-200 bg-white text-ink-700 hover:border-ink-300 hover:bg-ink-50 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-200 dark:hover:border-ink-600',
              )}
            >
              <span className="flex items-center gap-2 font-medium leading-tight">
                <input
                  type="radio"
                  name={name}
                  value={o.value}
                  checked={checked}
                  onChange={() => onChange(o.value)}
                  className="sr-only"
                />
                <span
                  aria-hidden
                  className={cn(
                    'grid h-4 w-4 shrink-0 place-items-center rounded-full border',
                    checked ? 'border-brand-500 bg-brand-500' : 'border-ink-300 dark:border-ink-600',
                  )}
                >
                  {checked ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
                </span>
                {o.label}
              </span>
              {o.description ? <span className="mt-1 pl-6 text-xs text-ink-500 dark:text-ink-400">{o.description}</span> : null}
            </label>
          );
        })}
      </div>
      {error ? (
        <p className="text-sm text-danger">{error}</p>
      ) : hint ? (
        <p className="text-sm text-ink-500 dark:text-ink-400">{hint}</p>
      ) : null}
    </fieldset>
  );
}
