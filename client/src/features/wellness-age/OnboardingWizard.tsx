import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Activity,
  Stethoscope,
  Brain,
  Ruler,
  Weight,
  Moon,
  Droplets,
  HeartPulse,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Check,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { ChoiceGroup } from '@/components/ui/ChoiceGroup';
import { cn } from '@/lib/cn';
import {
  DEFAULT_PROFILE,
  GENDER,
  ACTIVITY,
  DIET,
  SMOKING,
  ALCOHOL,
  STRESS,
  SCREEN_TIME,
  OCCUPATION,
  WORK_SHIFT,
  WALKING,
  DIABETES,
  YES_NO,
  FAMILY_HISTORY,
  MEDICATIONS,
  MOOD,
  ENERGY,
  BURNOUT,
  ANXIETY,
  MEDITATION,
  SOCIAL,
  type WellnessProfile,
} from './profile';

const STEPS = [
  { icon: User, title: 'Basic information', subtitle: 'The essentials to personalize your analysis.' },
  { icon: Activity, title: 'Lifestyle', subtitle: 'Your daily habits shape your wellness age the most.' },
  { icon: Stethoscope, title: 'Medical history', subtitle: 'Optional context for a sharper picture.' },
  { icon: Brain, title: 'Mental wellness', subtitle: 'How you feel matters as much as the physical.' },
];

/** Height input with a cm ⇄ ft/in unit toggle. Canonical value is always cm. */
function HeightField({ cm, onCm, error }: { cm: string; onCm: (cm: string) => void; error?: string }) {
  const [unit, setUnit] = useState<'cm' | 'ftin'>('cm');
  const totalInches = Math.round((parseFloat(cm) || 0) / 2.54);
  const [feet, setFeet] = useState(String(Math.floor(totalInches / 12) || ''));
  const [inches, setInches] = useState(String(totalInches % 12 || ''));

  const applyImperial = (f: string, i: string) => {
    const total = (parseInt(f || '0', 10) || 0) * 12 + (parseInt(i || '0', 10) || 0);
    onCm(total > 0 ? String(Math.round(total * 2.54)) : '');
  };
  const switchTo = (next: 'cm' | 'ftin') => {
    if (next === 'ftin') {
      const t = Math.round((parseFloat(cm) || 0) / 2.54);
      setFeet(String(Math.floor(t / 12) || ''));
      setInches(String(t % 12 || ''));
    }
    setUnit(next);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-ink-700 dark:text-ink-200">Height</label>
        <div className="inline-flex rounded-lg border border-ink-300 p-0.5 dark:border-ink-700">
          {(['cm', 'ftin'] as const).map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => switchTo(u)}
              className={cn(
                'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                unit === u
                  ? 'bg-brand-600 text-white'
                  : 'text-ink-500 hover:text-ink-800 dark:text-ink-400 dark:hover:text-ink-100',
              )}
            >
              {u === 'cm' ? 'Centimetres' : 'Feet & inches'}
            </button>
          ))}
        </div>
      </div>
      {unit === 'cm' ? (
        <Input
          label="Height in centimetres"
          labelHidden
          type="number"
          leftIcon={<Ruler className="h-4 w-4" />}
          value={cm}
          error={error}
          onChange={(e) => onCm(e.target.value)}
        />
      ) : (
        <>
          <div className="grid gap-4">
            <Input label="Feet" type="number" placeholder="5" value={feet}
              onChange={(e) => { setFeet(e.target.value); applyImperial(e.target.value, inches); }} />
            <Input label="Inches" type="number" placeholder="7" value={inches}
              onChange={(e) => { setInches(e.target.value); applyImperial(feet, e.target.value); }} />
          </div>
          {error ? <p className="text-sm text-danger">{error}</p> : null}
        </>
      )}
    </div>
  );
}

export function OnboardingWizard({ onAnalyze }: { onAnalyze: (profile: WellnessProfile) => void }) {
  const [profile, setProfile] = useState<WellnessProfile>(DEFAULT_PROFILE);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [step, setStep] = useState(0);

  const set = (key: keyof WellnessProfile) => (value: string) =>
    setProfile((p) => ({ ...p, [key]: value }));

  const toggleFamily = (value: string) =>
    setProfile((p) => {
      if (value === 'none') return { ...p, familyHistory: ['none'] };
      const without = p.familyHistory.filter((v) => v !== 'none');
      return {
        ...p,
        familyHistory: without.includes(value)
          ? without.filter((v) => v !== value)
          : [...without, value],
      };
    });

  const validateStep = (s: number): Record<string, string> => {
    const e: Record<string, string> = {};
    if (s === 0) {
      const age = Number(profile.age);
      if (!profile.age || Number.isNaN(age) || age < 18 || age > 100) e.age = 'Enter an age 18–100';
      if (!profile.gender) e.gender = 'Select one';
      const h = Number(profile.heightCm);
      if (!profile.heightCm || h < 120 || h > 230) e.heightCm = 'Enter a valid height';
      const w = Number(profile.weightKg);
      if (!profile.weightKg || w < 30 || w > 300) e.weightKg = 'Enter a valid weight';
    }
    return e;
  };

  const isLast = step === STEPS.length - 1;
  const next = () => {
    const e = validateStep(step);
    setErrors(e);
    if (Object.keys(e).length === 0) setStep((v) => Math.min(STEPS.length - 1, v + 1));
  };
  const back = () => setStep((v) => Math.max(0, v - 1));
  const finish = () => {
    const e = validateStep(0);
    if (Object.keys(e).length > 0) {
      setErrors(e);
      setStep(0);
      return;
    }
    onAnalyze(profile);
  };

  const Meta = STEPS[step]!;

  return (
    <div>
      {/* Step rail */}
      <div className="mb-8 flex items-center justify-between">
        {STEPS.map((s, i) => {
          const state = i < step ? 'done' : i === step ? 'active' : 'todo';
          return (
            <div key={s.title} className="flex flex-1 items-center">
              <div className="flex flex-col items-center">
                <span
                  className={cn(
                    'grid h-10 w-10 place-items-center rounded-full border-2 transition-colors',
                    state === 'done' && 'border-secondary-500 bg-secondary-500 text-white',
                    state === 'active' && 'border-brand-600 bg-brand-600 text-white',
                    state === 'todo' && 'border-ink-200 bg-white text-ink-400 dark:border-ink-700 dark:bg-ink-900',
                  )}
                >
                  {state === 'done' ? <Check className="h-4 w-4" /> : <s.icon className="h-4 w-4" />}
                </span>
                <span className={cn('mt-1.5 hidden text-xs font-medium sm:block', state === 'todo' ? 'text-ink-400' : 'text-ink-700 dark:text-ink-200')}>
                  {s.title.split(' ')[0]}
                </span>
              </div>
              {i < STEPS.length - 1 ? (
                <div className={cn('mx-2 h-0.5 flex-1 rounded-full', i < step ? 'bg-secondary-500' : 'bg-ink-200 dark:bg-ink-700')} />
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Header */}
      <div className="mb-6 flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
          <Meta.icon className="h-6 w-6" />
        </span>
        <div>
          <h2 className="text-lg font-bold text-ink-900 dark:text-white">{Meta.title}</h2>
          <p className="text-sm text-ink-500 dark:text-ink-400">{Meta.subtitle}</p>
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 18 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -18 }}
          transition={{ duration: 0.22 }}
          className="space-y-5"
        >
          {step === 0 ? (
            <>
              <Input label="Age (years)" type="number" inputMode="numeric" leftIcon={<User className="h-4 w-4" />}
                value={profile.age} error={errors.age} onChange={(e) => set('age')(e.target.value)} />
              <ChoiceGroup label="Gender" options={GENDER} columns={3} value={profile.gender} error={errors.gender} onChange={set('gender')} />
              <HeightField cm={profile.heightCm} onCm={set('heightCm')} error={errors.heightCm} />
              <Input label="Weight (kilograms)" type="number" leftIcon={<Weight className="h-4 w-4" />}
                value={profile.weightKg} error={errors.weightKg} onChange={(e) => set('weightKg')(e.target.value)} />
            </>
          ) : null}

          {step === 1 ? (
            <>
              <Input label="Sleep (hours per night)" type="number" step="0.5" leftIcon={<Moon className="h-4 w-4" />}
                value={profile.sleepHours} onChange={(e) => set('sleepHours')(e.target.value)} />
              <Input label="Water (litres per day)" type="number" step="0.1" leftIcon={<Droplets className="h-4 w-4" />}
                value={profile.waterLiters} onChange={(e) => set('waterLiters')(e.target.value)} />
              <Select label="How active are you?" options={ACTIVITY} value={profile.activityLevel} onChange={(e) => set('activityLevel')(e.target.value)} />
              <Select label="How would you describe your diet?" options={DIET} value={profile.dietQuality} onChange={(e) => set('dietQuality')(e.target.value)} />
              <Select label="How stressed have you felt lately?" options={STRESS} value={profile.stressLevel} onChange={(e) => set('stressLevel')(e.target.value)} />
              <Select label="Do you smoke?" options={SMOKING} value={profile.smoking} onChange={(e) => set('smoking')(e.target.value)} />
              <Select label="How often do you drink alcohol?" options={ALCOHOL} value={profile.alcohol} onChange={(e) => set('alcohol')(e.target.value)} />
              <Select label="Daily screen time" options={SCREEN_TIME} value={profile.screenTime} onChange={(e) => set('screenTime')(e.target.value)} />
              <Select label="Daily walking" options={WALKING} value={profile.walking} onChange={(e) => set('walking')(e.target.value)} />
              <Select label="Your occupation is mostly…" options={OCCUPATION} value={profile.occupation} onChange={(e) => set('occupation')(e.target.value)} />
              <ChoiceGroup label="Work shift" options={WORK_SHIFT} columns={4} value={profile.workShift} onChange={set('workShift')} />
            </>
          ) : null}

          {step === 2 ? (
            <>
              <div className="space-y-2">
                <label className="text-sm font-medium text-ink-700 dark:text-ink-200">
                  Blood pressure, in millimetres of mercury{' '}
                  <span className="font-normal text-ink-400">(optional)</span>
                </label>
                <div className="grid gap-4">
                  <Input label="Systolic" type="number" leftIcon={<HeartPulse className="h-4 w-4" />} placeholder="118"
                    value={profile.systolicBp} onChange={(e) => set('systolicBp')(e.target.value)} />
                  <Input label="Diastolic" type="number" leftIcon={<HeartPulse className="h-4 w-4" />} placeholder="76"
                    value={profile.diastolicBp} onChange={(e) => set('diastolicBp')(e.target.value)} />
                </div>
              </div>
              <ChoiceGroup label="Diabetes" options={DIABETES} columns={4} value={profile.diabetes} onChange={set('diabetes')} />
              <ChoiceGroup label="Diagnosed heart disease?" options={YES_NO} value={profile.heartDisease} onChange={set('heartDisease')} />
              <ChoiceGroup label="Family history (select any)" options={FAMILY_HISTORY} multi value={profile.familyHistory} onChange={toggleFamily} />
              <ChoiceGroup label="Regular medications" options={MEDICATIONS} columns={3} value={profile.medications} onChange={set('medications')} />
            </>
          ) : null}

          {step === 3 ? (
            <>
              <ChoiceGroup label="Overall mood lately" options={MOOD} columns={4} value={profile.mood} onChange={set('mood')} />
              <ChoiceGroup label="Energy levels" options={ENERGY} columns={3} value={profile.energy} onChange={set('energy')} />
              <ChoiceGroup label="Burnout" options={BURNOUT} columns={4} value={profile.burnout} onChange={set('burnout')} />
              <ChoiceGroup label="Anxiety level" options={ANXIETY} columns={3} value={profile.anxiety} onChange={set('anxiety')} />
              <ChoiceGroup label="Meditation / mindfulness" options={MEDITATION} columns={3} value={profile.meditation} onChange={set('meditation')} />
              <ChoiceGroup label="Social activity" options={SOCIAL} columns={3} value={profile.socialActivity} onChange={set('socialActivity')} />
            </>
          ) : null}
        </motion.div>
      </AnimatePresence>

      <div className="mt-8 flex items-center gap-3">
        {step > 0 ? (
          <Button type="button" variant="outline" onClick={back} leftIcon={<ArrowLeft className="h-4 w-4" />}>
            Back
          </Button>
        ) : null}
        {isLast ? (
          <Button type="button" variant="gradient" size="lg" className="flex-1" onClick={finish} leftIcon={<Sparkles className="h-4 w-4" />}>
            Analyze my wellness
          </Button>
        ) : (
          <Button type="button" variant="gradient" size="lg" className="flex-1" onClick={next} rightIcon={<ArrowRight className="h-4 w-4" />}>
            Continue
          </Button>
        )}
      </div>
    </div>
  );
}
