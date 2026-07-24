import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export interface WizardNavProps {
  isFirst: boolean;
  isLast: boolean;
  isSubmitting?: boolean;
  onPrev: () => void;
  onNext: () => void;
  onSubmit: () => void;
}

/** Previous / Next (or Submit on the final step) controls. */
export function WizardNav({ isFirst, isLast, isSubmitting, onPrev, onNext, onSubmit }: WizardNavProps) {
  return (
    <div className="mt-6 flex items-center justify-between gap-3">
      <Button type="button" variant="ghost" onClick={onPrev} disabled={isFirst} leftIcon={<ArrowLeft className="h-4 w-4" />}>
        Back
      </Button>
      {isLast ? (
        <Button type="button" variant="gradient" onClick={onSubmit} loading={isSubmitting} leftIcon={<Sparkles className="h-4 w-4" />}>
          See my projection
        </Button>
      ) : (
        <Button type="button" variant="primary" onClick={onNext} rightIcon={<ArrowRight className="h-4 w-4" />}>
          Continue
        </Button>
      )}
    </div>
  );
}
