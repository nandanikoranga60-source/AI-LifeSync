import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface Choice {
  value: string;
  label: string;
  emoji?: string;
  icon?: ReactNode;
}

interface ChoiceGroupProps {
  label: string;
  options: Choice[];
  /** Selected value (single) or values (multi). */
  value: string | string[];
  onChange: (value: string) => void;
  multi?: boolean;
  columns?: 2 | 3 | 4;
  error?: string;
}

/**
 * Apple-Health-style chip selector. Single-select by default; pass `multi` for a
 * toggleable multi-select. Emits the clicked value — the caller updates state.
 */
export function ChoiceGroup({
  label,
  options,
  value,
  onChange,
  columns = 2,
  error,
}: ChoiceGroupProps) {
  const selected = (v: string) => (Array.isArray(value) ? value.includes(v) : value === v);
  const colClass = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-2 sm:grid-cols-4' }[columns];

  return (
    <div className="space-y-2">
      <span className="block text-sm font-medium text-ink-700 dark:text-ink-200">{label}</span>
      <div className={cn('grid gap-2.5', colClass)}>
        {options.map((opt) => {
          const isOn = selected(opt.value);
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              aria-pressed={isOn}
              className={cn(
                'flex items-center gap-2 rounded-xl border px-3.5 py-3 text-left text-sm font-medium transition-all',
                isOn
                  ? 'border-brand-500 bg-brand-50 text-brand-700 shadow-sm dark:border-brand-400/60 dark:bg-brand-900/30 dark:text-brand-200'
                  : 'border-ink-200 bg-white text-ink-700 hover:border-ink-300 hover:bg-ink-50 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-200 dark:hover:border-ink-600',
              )}
            >
              {opt.emoji ? <span className="text-base leading-none">{opt.emoji}</span> : null}
              {opt.icon ? <span className={isOn ? 'text-brand-600 dark:text-brand-300' : 'text-ink-400'}>{opt.icon}</span> : null}
              <span className="leading-tight">{opt.label}</span>
            </button>
          );
        })}
      </div>
      {error ? <p className="text-sm text-danger">{error}</p> : null}
    </div>
  );
}
