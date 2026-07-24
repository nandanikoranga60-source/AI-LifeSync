import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';

export interface FormCardProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  children: ReactNode;
  /** Optional slot rendered at the top-right (e.g. a live BMI badge). */
  aside?: ReactNode;
}

/** Section container for a wizard step. Reusable titled panel over the base Card. */
export function FormCard({ title, description, icon: Icon, children, aside }: FormCardProps) {
  return (
    <Card>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          {Icon ? (
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
              <Icon className="h-5 w-5" />
            </span>
          ) : null}
          <div>
            <h2 className="text-lg font-semibold text-ink-900 dark:text-white">{title}</h2>
            {description ? <p className="text-sm text-ink-500 dark:text-ink-400">{description}</p> : null}
          </div>
        </div>
        {aside ? <div className="shrink-0">{aside}</div> : null}
      </div>
      <div className="mt-6 space-y-5">{children}</div>
    </Card>
  );
}
