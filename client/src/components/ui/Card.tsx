import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  /** Use the frosted-glass surface treatment. */
  glass?: boolean;
  /** Add a subtle hover lift (for clickable cards). */
  interactive?: boolean;
  /** Highlighted card with a neon glow (dark mode). */
  glow?: boolean;
}

/** Rounded surface container used for dashboard tiles and content panels. */
export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ children, glass = false, interactive = false, glow = false, className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'rounded-2xl p-6',
        glass
          ? 'glass shadow-[var(--shadow-soft)]'
          : cn(
              'border border-ink-200/80 bg-white shadow-[var(--shadow-soft)]',
              'dark:border-white/[0.08] dark:bg-ink-900 dark:shadow-[0_24px_60px_-40px_rgb(0_0_0_/_0.9)]',
            ),
        glow &&
          'dark:border-brand-400/25 dark:shadow-[0_0_0_1px_rgb(20_184_166_/_0.14),0_30px_80px_-30px_rgb(13_148_136_/_0.5)]',
        interactive &&
          'transition-all duration-200 hover:-translate-y-0.5 dark:hover:border-white/20 dark:hover:shadow-[0_0_0_1px_rgb(20_184_166_/_0.16),0_30px_80px_-30px_rgb(13_148_136_/_0.55)]',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  ),
);
Card.displayName = 'Card';
