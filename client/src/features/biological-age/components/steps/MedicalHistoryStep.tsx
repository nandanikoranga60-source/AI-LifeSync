import { HeartPulse } from 'lucide-react';
import { FormCard } from '../FormCard';
import { CheckboxField, NumberField, SelectField } from '../fields';
import { CHOLESTEROL_OPTIONS, DIABETES_OPTIONS } from '../../constants';

/** Step 3 — Medical history. All fields optional; blanks are treated as unknown. */
export function MedicalHistoryStep() {
  return (
    <FormCard title="Medical history" description="Optional, but sharpens your projection. Leave blanks if unsure." icon={HeartPulse}>
      <div className="grid gap-5 sm:grid-cols-2">
        <NumberField name="systolicBp" label="Blood pressure — systolic" suffix="mmHg" min={70} max={250} placeholder="120" inputMode="numeric" hint="Top number" />
        <NumberField name="diastolicBp" label="Blood pressure — diastolic" suffix="mmHg" min={40} max={150} placeholder="80" inputMode="numeric" hint="Bottom number" />
        <SelectField name="diabetes" label="Diabetes" options={DIABETES_OPTIONS} />
        <SelectField name="cholesterol" label="Cholesterol" options={CHOLESTEROL_OPTIONS} />
        <NumberField name="fastingBloodSugar" label="Fasting blood sugar" suffix="mg/dL" min={50} max={400} placeholder="90" inputMode="numeric" hint="Optional" />
      </div>

      <div className="space-y-2">
        <span className="block text-sm font-medium text-ink-700 dark:text-ink-200">Conditions</span>
        <CheckboxField name="heartDisease" label="Diagnosed heart disease" description="An existing cardiovascular condition." />
      </div>

      <div className="space-y-2">
        <span className="block text-sm font-medium text-ink-700 dark:text-ink-200">Family history</span>
        <p className="text-xs text-ink-400">First-degree relatives (parents, siblings) with any of these.</p>
        <div className="grid gap-2.5 sm:grid-cols-3">
          <CheckboxField name="familyHistory.heartDisease" label="Heart disease" />
          <CheckboxField name="familyHistory.diabetes" label="Diabetes" />
          <CheckboxField name="familyHistory.hypertension" label="Hypertension" />
        </div>
      </div>
    </FormCard>
  );
}
