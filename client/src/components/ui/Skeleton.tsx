import { cn } from '@/lib/cn';

/** Shimmering placeholder block for loading states. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-lg bg-ink-200/70 dark:bg-ink-800',
        className,
      )}
    />
  );
}

/** A card-shaped skeleton with a few lines. */
export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-ink-200/80 bg-white p-6 shadow-[var(--shadow-soft)] dark:border-ink-800 dark:bg-ink-900',
        className,
      )}
    >
      <Skeleton className="h-10 w-10 rounded-xl" />
      <Skeleton className="mt-4 h-3 w-24" />
      <Skeleton className="mt-2 h-6 w-16" />
    </div>
  );
}
