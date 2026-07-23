import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Sparkles, ArrowLeft, RotateCcw, BookOpenText } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/ui/Logo';
import { Alert } from '@/components/ui/Alert';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { cn } from '@/lib/cn';
import { OnboardingWizard } from '@/features/wellness-age/OnboardingWizard';
import { AnalyzingOverlay } from '@/features/wellness-age/AnalyzingOverlay';
import { ResultDashboard } from '@/features/wellness-age/ResultDashboard';
import { WellnessGuide } from '@/features/wellness-age/WellnessGuide';
import { wellnessApi } from '@/features/wellness-age/api';
import { profileToFormValues, type WellnessProfile } from '@/features/wellness-age/profile';
import { wellnessFormSchema } from '@/features/wellness-age/validation';
import { fieldErrors } from '@/lib/zod-errors';
import type { WellnessAgeInput, WellnessAgeResult as Result } from '@/features/wellness-age/types';
import { toApiError } from '@/services/api-client';

type Phase = 'onboarding' | 'analyzing' | 'result' | 'guide';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function WellnessAgePage() {
  const [phase, setPhase] = useState<Phase>('onboarding');
  const [result, setResult] = useState<Result | null>(null);
  const [input, setInput] = useState<WellnessAgeInput | null>(null);
  const [error, setError] = useState<string | null>(null);

  const scrollTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const onAnalyze = async (profile: WellnessProfile) => {
    setError(null);
    const parsed = wellnessFormSchema.safeParse(profileToFormValues(profile));
    if (!parsed.success) {
      const first = Object.values(fieldErrors(parsed.error))[0];
      setError(first ?? 'Please review your answers.');
      scrollTop();
      return;
    }
    setPhase('analyzing');
    scrollTop();
    try {
      // Run the real prediction, but let the analysis animation play out.
      const [res] = await Promise.all([wellnessApi.estimate(parsed.data), delay(2800)]);
      setResult(res);
      setInput(parsed.data);
      setPhase('result');
      scrollTop();
    } catch (err) {
      setError(toApiError(err).message);
      setPhase('onboarding');
      scrollTop();
    }
  };

  const editAnswers = () => {
    setPhase('onboarding');
    scrollTop();
  };

  return (
    <div className="min-h-full bg-ink-50 dark:bg-ink-950">
      <header className="sticky top-0 z-30 border-b border-ink-200/70 bg-ink-50/80 backdrop-blur-xl dark:border-ink-800/70 dark:bg-ink-950/70">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link to="/">
            <Logo />
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link to="/app" className="text-sm font-medium text-brand-600 hover:underline dark:text-brand-400">
              My account
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10">
        {/* Onboarding (kept mounted so answers persist when editing) */}
        <div className={cn((phase === 'result' || phase === 'guide') && 'hidden')}>
          <div className="mx-auto max-w-xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-sm font-medium text-brand-700 dark:border-brand-800 dark:bg-brand-900/40 dark:text-brand-300">
              <Sparkles className="h-4 w-4" /> AI Wellness Analysis
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink-900 md:text-4xl dark:text-white">
              Let’s analyze your wellness
            </h1>
            <p className="mt-3 text-ink-600 dark:text-ink-300">
              A quick, private assessment. Our AI reviews your lifestyle to estimate your wellness age
              and show exactly what’s helping and hurting it — with a plan to improve.
            </p>
          </div>

          {error ? (
            <div className="mx-auto mt-6 max-w-xl">
              <Alert tone="error">{error}</Alert>
            </div>
          ) : null}

          <Card className="mx-auto mt-8 max-w-xl">
            <OnboardingWizard onAnalyze={onAnalyze} />
          </Card>
        </div>

        {/* Result dashboard */}
        {phase === 'result' && result && input ? (
          <div>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <Button variant="outline" size="sm" onClick={editAnswers} leftIcon={<ArrowLeft className="h-4 w-4" />}>
                Edit answers
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  variant="gradient"
                  size="sm"
                  onClick={() => {
                    setPhase('guide');
                    scrollTop();
                  }}
                  leftIcon={<BookOpenText className="h-4 w-4" />}
                >
                  View full guide
                </Button>
                <Button variant="ghost" size="sm" onClick={editAnswers} leftIcon={<RotateCcw className="h-4 w-4" />}>
                  Re-analyze
                </Button>
              </div>
            </div>
            <ResultDashboard result={result} input={input} />
          </div>
        ) : null}

        {/* Full guide (next page) */}
        {phase === 'guide' && result ? (
          <WellnessGuide
            result={result}
            onBack={() => {
              setPhase('result');
              scrollTop();
            }}
          />
        ) : null}
      </main>

      <AnimatePresence>{phase === 'analyzing' ? <AnalyzingOverlay /> : null}</AnimatePresence>
    </div>
  );
}
