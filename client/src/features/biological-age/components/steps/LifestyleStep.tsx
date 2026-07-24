import { Activity } from 'lucide-react';
import { FormCard } from '../FormCard';
import { NumberField, RadioField, SelectField, SliderField } from '../fields';
import {
  ACTIVITY_OPTIONS,
  ALCOHOL_OPTIONS,
  DIET_QUALITY_OPTIONS,
  OCCUPATION_OPTIONS,
  SLEEP_QUALITY_OPTIONS,
  SMOKING_OPTIONS,
} from '../../constants';

/** Step 2 — Lifestyle & daily habits. */
export function LifestyleStep() {
  return (
    <FormCard title="Lifestyle" description="Your everyday habits — the biggest lever on biological age." icon={Activity}>
      <div className="grid gap-5 sm:grid-cols-2">
        <SliderField name="sleepHours" label="Sleep duration" min={3} max={12} step={0.5} unit="h" minLabel="3h" maxLabel="12h" />
        <SelectField name="sleepQuality" label="Sleep quality" options={SLEEP_QUALITY_OPTIONS} />
        <SliderField name="exerciseMinutes" label="Daily exercise" min={0} max={120} step={5} unit="min" minLabel="0" maxLabel="120+" />
        <NumberField name="stepsPerDay" label="Steps per day" suffix="steps" min={0} max={40000} step={500} placeholder="7000" inputMode="numeric" />
        <SliderField name="waterLiters" label="Water intake" min={0} max={5} step={0.1} unit="L" minLabel="0" maxLabel="5L" />
        <SliderField name="stressLevel" label="Stress level" min={1} max={10} step={1} minLabel="Calm" maxLabel="Very high" format={(v) => `${v}/10`} />
        <SliderField name="screenTimeHours" label="Screen time" min={0} max={16} step={0.5} unit="h" minLabel="0" maxLabel="16h" />
        <SliderField name="sittingHours" label="Sitting hours" min={0} max={16} step={0.5} unit="h" minLabel="0" maxLabel="16h" />
      </div>

      <RadioField name="dietQuality" label="Diet quality" options={DIET_QUALITY_OPTIONS} columns={4} />
      <RadioField name="activityLevel" label="Overall activity level" options={ACTIVITY_OPTIONS} columns={3} />
      <RadioField name="occupation" label="Occupation type" options={OCCUPATION_OPTIONS} columns={4} />

      <div className="grid gap-5 sm:grid-cols-2">
        <RadioField name="smoking" label="Smoking" options={SMOKING_OPTIONS} columns={4} />
        <RadioField name="alcohol" label="Alcohol" options={ALCOHOL_OPTIONS} columns={3} />
      </div>
    </FormCard>
  );
}
