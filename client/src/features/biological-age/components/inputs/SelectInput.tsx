import { useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  options: readonly SelectOption[];
  error?: string;
  hint?: string;
  labelHidden?: boolean;
}

/** Pure, controlled, accessible select. Emits the chosen string value. */
export function SelectInput({ label, value, onChange, onBlur, options, error, hint, labelHidden }: SelectInputProps) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={labelHidden ? 'sr-only' : 'block text-sm font-medium text-ink-700 dark:text-ink-200'}>
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            'w-full cursor-pointer appearance-none rounded-xl border bg-white py-2.5 pl-3.5 pr-10 text-sm text-ink-900 shadow-sm transition',
            'focus:outline-none focus:ring-2 focus:ring-brand-500/40 dark:bg-ink-950 dark:text-ink-100',
            error ? 'border-danger' : 'border-ink-300 focus:border-brand-500 dark:border-ink-700',
          )}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
      </div>
      {error ? (
        <p id={`${id}-error`} className="text-sm text-danger">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-ink-500 dark:text-ink-400">{hint}</p>
      ) : null}
    </div>
  );
}
