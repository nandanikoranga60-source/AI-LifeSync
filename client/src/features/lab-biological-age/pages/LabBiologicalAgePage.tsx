import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, FlaskConical, Loader2 } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { BiologicalAgeMethodNote } from '@/components/BiologicalAgeMethodNote';
import { LabInputForm } from '../components/LabInputForm';
import { LabResultPanel } from '../components/LabResultPanel';
import { useLabBiologicalAge } from '../useLabBiologicalAge';
import type { LabBiologicalAgeInput } from '../types';

/**
 * Lab-Based Biological Age — standalone calculator page.
 *
 * Separate from the lifestyle projection at /biological-age: different inputs,
 * a different model, and no shared state. Both are linked from the method note
 * so users can move between them.
 */
export function LabBiologicalAgePage() {
  const { estimate, result, isPending, isError, error, reset } = useLabBiologicalAge();
  const [submitted, setSubmitted] = useState(false);
  const lastInput = useRef<LabBiologicalAgeInput | null>(null);

  const scrollTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const handleSubmit = useCallback(
    (input: LabBiologicalAgeInput) => {
      lastInput.current = input;
      setSubmitted(true);
      estimate(input);
      scrollTop();
    },
    [estimate],
  );

  const retry = useCallback(() => {
    if (lastInput.current) estimate(lastInput.current);
  }, [estimate]);

  const editValues = useCallback(() => {
    setSubmitted(false);
    reset();
    scrollTop();
  }, [reset]);

  const showResult = submitted && !!result;

  return (
    <div className="min-h-full bg-ink-50 dark:bg-ink-950">
      <header className="sticky top-0 z-30 border-b border-ink-200/70 bg-ink-50/80 backdrop-blur-xl dark:border-ink-800/70 dark:bg-ink-950/70">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <Link to="/">
            <Logo />
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              to="/app"
              className="text-sm font-medium text-brand-600 hover:underline dark:text-brand-400"
            >
              My account
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-10">
        {!submitted && (
          <div className="mx-auto mb-8 max-w-xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-sm font-medium text-brand-700 dark:border-brand-800 dark:bg-brand-900/40 dark:text-brand-300">
              <FlaskConical className="h-4 w-4" /> Lab-Based Biological Age
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink-900 md:text-4xl dark:text-white">
              What your bloodwork says about your age
            </h1>
            <p className="mt-3 text-ink-600 dark:text-ink-300">
              Enter the lab values you have. A model trained on national health survey data with
              long-term mortality follow-up estimates your biological age — you only need your age
              and sex to start.
            </p>
          </div>
        )}

        <BiologicalAgeMethodNote current="lab" className="mb-6" />

        {!submitted && <LabInputForm onSubmit={handleSubmit} isSubmitting={isPending} />}

        {submitted && isPending && (
          <Card
            className="flex flex-col items-center justify-center gap-3 py-14 text-center"
            aria-live="polite"
            aria-busy
          >
            <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
            <p className="text-sm font-medium text-ink-600 dark:text-ink-300">
              Scoring your biomarkers…
            </p>
          </Card>
        )}

        {submitted && isError && (
          <Card className="flex flex-col items-center justify-center gap-4 py-14 text-center" role="alert">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-danger/10 text-danger">
              <AlertCircle className="h-6 w-6" />
            </span>
            <div>
              <p className="font-semibold text-ink-900 dark:text-white">
                We couldn’t calculate your lab-based age
              </p>
              <p className="mt-1 max-w-md text-sm text-ink-500 dark:text-ink-400">
                {error?.message ?? 'Something went wrong.'}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="primary" size="sm" onClick={retry}>
                Try again
              </Button>
              <Button variant="outline" size="sm" onClick={editValues}>
                Edit values
              </Button>
            </div>
            <p className="max-w-sm text-xs text-ink-400">
              The lifestyle calculator is unaffected and still available.
            </p>
          </Card>
        )}

        {showResult && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={editValues}
                leftIcon={<ArrowLeft className="h-4 w-4" />}
              >
                Edit values
              </Button>
            </div>
            <LabResultPanel result={result} />
          </div>
        )}
      </main>
    </div>
  );
}
