import { cn } from '@/lib/cn';

/** AI LifeSync wordmark with a pulse/heartbeat glyph. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 font-semibold', className)}>
      <span className="grid h-9 w-9 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-accent-500 text-white shadow-[var(--shadow-glow)]">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
          <path
            d="M3 12h3l2-5 3 10 2.5-7L18 12h3"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="text-lg tracking-tight">
        AI<span className="text-brand-600 dark:text-brand-400">LifeSync</span>
      </span>
    </span>
  );
}
