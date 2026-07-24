import { AlertCircle, Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

/** Loading state shown while the backend computes the projection. */
export function LoadingState({ message = 'Calculating your projection…' }: { message?: string }) {
  return (
    <Card className="flex flex-col items-center justify-center gap-3 py-14 text-center" aria-live="polite" aria-busy>
      <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
      <p className="text-sm font-medium text-ink-600 dark:text-ink-300">{message}</p>
    </Card>
  );
}

/** Error state with a retry affordance. */
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Card className="flex flex-col items-center justify-center gap-4 py-14 text-center" role="alert">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-danger/10 text-danger">
        <AlertCircle className="h-6 w-6" />
      </span>
      <div>
        <p className="font-semibold text-ink-900 dark:text-white">We couldn’t calculate your projection</p>
        <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">{message}</p>
      </div>
      {onRetry ? (
        <Button variant="primary" size="sm" onClick={onRetry}>Try again</Button>
      ) : null}
    </Card>
  );
}

/** Empty state — nothing submitted yet. */
export function EmptyProjectionState() {
  return (
    <Card className="flex flex-col items-center justify-center gap-3 py-14 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-50 text-brand-500 dark:bg-brand-900/40 dark:text-brand-300">
        <Sparkles className="h-6 w-6" />
      </span>
      <p className="max-w-xs text-sm text-ink-500 dark:text-ink-400">
        Complete the assessment to see your biological age and 20-year projection.
      </p>
    </Card>
  );
}
