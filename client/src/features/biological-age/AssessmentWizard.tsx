import { FormProvider } from 'react-hook-form';
import { AnimatePresence, motion } from 'framer-motion';
import { Stepper } from './components/Stepper';
import { ProgressBar } from './components/ProgressBar';
import { WizardNav } from './components/WizardNav';
import { PersonalInfoStep } from './components/steps/PersonalInfoStep';
import { LifestyleStep } from './components/steps/LifestyleStep';
import { MedicalHistoryStep } from './components/steps/MedicalHistoryStep';
import { ReviewStep } from './components/steps/ReviewStep';
import { useAssessmentForm } from './hooks/useAssessmentForm';
import { WIZARD_STEPS } from './constants';
import type { AssessmentParsed } from './schemas/assessment.schema';
import type { WizardStepId } from './types';

const STEP_VIEW: Record<WizardStepId, React.ComponentType> = {
  personal: PersonalInfoStep,
  lifestyle: LifestyleStep,
  medical: MedicalHistoryStep,
  review: ReviewStep,
};

export interface AssessmentWizardProps {
  onComplete: (values: AssessmentParsed) => void;
  isSubmitting?: boolean;
}

/**
 * The multi-step biological-age assessment. Owns form state, step navigation,
 * validation and auto-save (via useAssessmentForm) and renders the active step
 * with an animated transition. Emits parsed, API-ready values on completion.
 */
export function AssessmentWizard({ onComplete, isSubmitting }: AssessmentWizardProps) {
  const { form, step, stepIndex, isFirst, isLast, goNext, goPrev, goToStep, submit } = useAssessmentForm(onComplete);
  const StepView = STEP_VIEW[step.id];
  const progress = ((stepIndex + 1) / WIZARD_STEPS.length) * 100;

  return (
    <FormProvider {...form}>
      <form
        onSubmit={(e) => e.preventDefault()}
        className="space-y-6"
        noValidate
      >
        <div className="space-y-4">
          <Stepper steps={WIZARD_STEPS} current={stepIndex} onStepClick={goToStep} />
          <ProgressBar value={progress} label={`Step ${stepIndex + 1} of ${WIZARD_STEPS.length}`} showValue />
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step.id}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            <StepView />
          </motion.div>
        </AnimatePresence>

        <WizardNav
          isFirst={isFirst}
          isLast={isLast}
          isSubmitting={isSubmitting}
          onPrev={goPrev}
          onNext={goNext}
          onSubmit={submit}
        />
      </form>
    </FormProvider>
  );
}
