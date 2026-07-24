import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { StepMeta } from '../constants';

export interface StepperProps {
  steps: StepMeta[];
  current: number;
  /** Allow navigating back to an already-completed step. */
  onStepClick?: (index: number) => void;
}

/**
 * Horizontal step indicator. Completed steps are clickable (to go back);
 * upcoming steps are disabled. Announces the active step to assistive tech.
 */
export function Stepper({ steps, current, onStepClick }: StepperProps) {
  return (
    <nav aria-label="Assessment progress">
      <ol className="flex items-center">
        {steps.map((step, i) => {
          const complete = i < current;
          const active = i === current;
          const clickable = complete && !!onStepClick;
          return (
            <li key={step.id} className={cn('flex items-center', i < steps.length - 1 && 'flex-1')}>
              <button
                type="button"
                disabled={!clickable}
                onClick={() => clickable && onStepClick(i)}
                aria-current={active ? 'step' : undefined}
                className={cn('group flex items-center gap-2.5 text-left', clickable && 'cursor-pointer')}
              >
                <span
                  className={cn(
                    'grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 text-sm font-semibold transition-colors',
                    active && 'border-brand-500 bg-brand-500 text-white',
                    complete && 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300',
                    !active && !complete && 'border-ink-200 text-ink-400 dark:border-ink-700',
                  )}
                >
                  {complete ? <Check className="h-4 w-4" /> : i + 1}
                </span>
                <span className="hidden sm:flex sm:flex-col">
                  <span className={cn('text-sm font-semibold leading-tight', active ? 'text-ink-900 dark:text-white' : 'text-ink-500 dark:text-ink-400')}>
                    {step.title}
                  </span>
                  <span className="text-xs text-ink-400">{step.description}</span>
                </span>
              </button>
              {i < steps.length - 1 && (
                <span className={cn('mx-2 h-0.5 flex-1 rounded-full transition-colors sm:mx-3', i < current ? 'bg-brand-500' : 'bg-ink-200 dark:bg-ink-800')} />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
