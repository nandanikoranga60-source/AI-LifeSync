import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Button } from '@/components/ui/Button';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { BiologicalAgeMethodNote } from '@/components/BiologicalAgeMethodNote';
import { AssessmentWizard } from '../AssessmentWizard';
import { LoadingState, ErrorState } from '../components/states/ProjectionStates';
import { ResultDashboard } from '../components/dashboard';
import { useProjectBiologicalAge } from '../hooks/useProjectBiologicalAge';
import { clearDraft } from '../hooks/useAutoSaveDraft';
import type { AssessmentParsed } from '../schemas/assessment.schema';
import type { BiologicalAgeInput } from '../types';

/**
 * Biological Age Projection — assessment page.
 *
 * Hosts the multi-step wizard and drives submission to the backend (source of
 * truth). Renders loading / error+retry / success states. The full dashboard &
 * visualizations arrive in Step 4 — for now, success shows a confirmation card.
 */
export function BiologicalAgePage() {
  const { project, result, isPending, isError, error, reset } = useProjectBiologicalAge();
  const [submitted, setSubmitted] = useState(false);
  const lastInput = useRef<BiologicalAgeInput | null>(null);

  const scrollTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const handleComplete = useCallback(
    (values: AssessmentParsed) => {
      lastInput.current = values;
      setSubmitted(true);
      project(values);
      scrollTop();
    },
    [project],
  );

  const retry = useCallback(() => {
    if (lastInput.current) project(lastInput.current);
  }, [project]);

  const editAnswers = useCallback(() => {
    setSubmitted(false);
    reset();
    scrollTop();
  }, [reset]);

  const showResult = submitted && !!result;

  return (
    <div className="min-h-full bg-ink-50 dark:bg-ink-950">
      <header className="sticky top-0 z-30 border-b border-ink-200/70 bg-ink-50/80 backdrop-blur-xl dark:border-ink-800/70 dark:bg-ink-950/70">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <Link to="/"><Logo /></Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link to="/app" className="text-sm font-medium text-brand-600 hover:underline dark:text-brand-400">My account</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-10">
        {!submitted && (
          <div className="mx-auto mb-8 max-w-xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-sm font-medium text-brand-700 dark:border-brand-800 dark:bg-brand-900/40 dark:text-brand-300">
              <Sparkles className="h-4 w-4" /> Biological Age Projection
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink-900 md:text-4xl dark:text-white">
              See how today’s habits shape your future
            </h1>
            <p className="mt-3 text-ink-600 dark:text-ink-300">
              A quick assessment projects your biological age over the next 5, 10 and 20 years — and shows how
              much healthier choices could change it.
            </p>
          </div>
        )}

        <BiologicalAgeMethodNote current="lifestyle" className="mb-6" />

        {!submitted && <AssessmentWizard onComplete={handleComplete} isSubmitting={isPending} />}

        {submitted && isPending && <LoadingState />}

        {submitted && isError && (
          <ErrorState message={error?.message ?? 'Something went wrong.'} onRetry={retry} />
        )}

        {showResult && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button variant="outline" size="sm" onClick={editAnswers} leftIcon={<ArrowLeft className="h-4 w-4" />}>
                Edit answers
              </Button>
              <Button variant="ghost" size="sm" onClick={() => { clearDraft(); editAnswers(); }}>
                Start over
              </Button>
            </div>
            <ResultDashboard result={result} />
          </div>
        )}
      </main>
    </div>
  );
}
