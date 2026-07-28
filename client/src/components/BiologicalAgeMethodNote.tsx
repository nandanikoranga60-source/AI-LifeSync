import { Link } from 'react-router-dom';
import { Activity, FlaskConical, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/cn';

/**
 * Explains the two independent biological-age calculators and links to the other
 * one. Rendered on both pages so a user always knows which estimate they are
 * looking at and how to reach the alternative.
 *
 * The two are genuinely different methods, not two skins on one engine:
 * the lifestyle estimate is computed from habits by a transparent rule-based
 * model, while the lab estimate is scored by a Random Forest trained on NHANES
 * mortality follow-up. Neither falls back to the other.
 */
export function BiologicalAgeMethodNote({
  current,
  className,
}: {
  current: 'lifestyle' | 'lab';
  className?: string;
}) {
  const isLifestyle = current === 'lifestyle';

  return (
    <section
      aria-label="How this estimate is calculated"
      className={cn(
        'rounded-2xl border border-ink-200/80 bg-white p-5 dark:border-ink-800 dark:bg-ink-900',
        className,
      )}
    >
      <h2 className="text-sm font-semibold text-ink-900 dark:text-white">
        Two ways to estimate biological age
      </h2>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <MethodTile
          active={isLifestyle}
          icon={<Activity className="h-4 w-4" />}
          title="Lifestyle Biological Age"
          body="An estimate based on your habits — sleep, exercise, diet, stress and smoking. Best for seeing how daily choices shape your future."
        />
        <MethodTile
          active={!isLifestyle}
          icon={<FlaskConical className="h-4 w-4" />}
          title="Lab-Based Biological Age"
          body="Calculated from blood biomarkers and clinical measurements. More accurate when laboratory data is available."
        />
      </div>

      <Link
        to={isLifestyle ? '/lab-biological-age' : '/biological-age'}
        className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:underline dark:text-brand-400"
      >
        {isLifestyle
          ? 'Have recent bloodwork? Try the Lab-Based calculator'
          : 'No lab results? Try the Lifestyle calculator'}
        <ArrowRight className="h-4 w-4" />
      </Link>

      <p className="mt-3 text-xs text-ink-500 dark:text-ink-400">
        Both are educational estimates, not a clinical diagnosis or medical advice. They are
        calculated independently and will not always agree.
      </p>
    </section>
  );
}

function MethodTile({
  active,
  icon,
  title,
  body,
}: {
  active: boolean;
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div
      className={cn(
        'rounded-xl border p-3.5',
        active
          ? 'border-brand-300 bg-brand-50/70 dark:border-brand-700 dark:bg-brand-900/25'
          : 'border-ink-200 bg-ink-50/60 dark:border-ink-800 dark:bg-ink-950/40',
      )}
    >
      <p className="flex items-center gap-2 text-sm font-semibold text-ink-900 dark:text-white">
        <span
          className={cn(
            'grid h-6 w-6 place-items-center rounded-lg',
            active
              ? 'bg-brand-100 text-brand-700 dark:bg-brand-800/60 dark:text-brand-200'
              : 'bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-300',
          )}
        >
          {icon}
        </span>
        {title}
        {active ? (
          <span className="ml-auto rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">
            You’re here
          </span>
        ) : null}
      </p>
      <p className="mt-2 text-xs leading-relaxed text-ink-600 dark:text-ink-300">{body}</p>
    </div>
  );
}
