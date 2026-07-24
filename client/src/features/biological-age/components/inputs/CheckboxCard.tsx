import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface CheckboxCardProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** Accessible boolean toggle rendered as a selectable card (real checkbox). */
export function CheckboxCard({ label, description, checked, onChange }: CheckboxCardProps) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 text-sm transition-all',
        'focus-within:ring-2 focus-within:ring-brand-500/40',
        checked
          ? 'border-brand-500 bg-brand-50 dark:border-brand-400/60 dark:bg-brand-900/30'
          : 'border-ink-200 bg-white hover:border-ink-300 hover:bg-ink-50 dark:border-ink-700 dark:bg-ink-900 dark:hover:border-ink-600',
      )}
    >
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="sr-only" />
      <span
        aria-hidden
        className={cn(
          'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition',
          checked ? 'border-brand-500 bg-brand-500 text-white' : 'border-ink-300 dark:border-ink-600',
        )}
      >
        {checked ? <Check className="h-3.5 w-3.5" /> : null}
      </span>
      <span className="flex flex-col">
        <span className={cn('font-medium leading-tight', checked ? 'text-brand-700 dark:text-brand-200' : 'text-ink-800 dark:text-ink-100')}>
          {label}
        </span>
        {description ? <span className="mt-0.5 text-xs text-ink-500 dark:text-ink-400">{description}</span> : null}
      </span>
    </label>
  );
}
