import { useWatch, useFormContext } from 'react-hook-form';
import { User } from 'lucide-react';
import { FormCard } from '../FormCard';
import { BmiIndicator } from '../BmiIndicator';
import { NumberField, RadioField } from '../fields';
import { GENDER_OPTIONS } from '../../constants';
import { computeBmi } from '../../utils/bmi';
import type { AssessmentFormValues } from '../../schemas/assessment.schema';

/** Step 1 — Personal information, with live BMI as height/weight change. */
export function PersonalInfoStep() {
  const { control } = useFormContext<AssessmentFormValues>();
  const [heightCm, weightKg] = useWatch({ control, name: ['heightCm', 'weightKg'] });
  const bmi = computeBmi(Number(heightCm) || 0, Number(weightKg) || 0);

  return (
    <FormCard
      title="Personal information"
      description="The basics we need to anchor your projection."
      icon={User}
      aside={<BmiIndicator bmi={bmi} />}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <NumberField name="actualAge" label="Age" suffix="yrs" min={18} max={100} placeholder="30" inputMode="numeric" />
        <div className="sm:pt-0">
          <RadioField name="gender" label="Gender" options={GENDER_OPTIONS} columns={3} />
        </div>
        <NumberField name="heightCm" label="Height" suffix="cm" min={120} max={230} step={0.5} placeholder="175" />
        <NumberField name="weightKg" label="Weight" suffix="kg" min={30} max={300} step={0.1} placeholder="72" />
      </div>
      <p className="text-xs text-ink-400">
        BMI is calculated automatically from your height and weight — it updates as you type.
      </p>
    </FormCard>
  );
}
