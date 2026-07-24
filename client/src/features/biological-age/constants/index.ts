import type { WizardStepId } from '../types';

/** localStorage key for auto-saved assessment progress. */
export const AUTOSAVE_KEY = 'lifesync:bioage:draft';

/** Ordered wizard steps with metadata for the stepper. */
export interface StepMeta {
  id: WizardStepId;
  title: string;
  description: string;
}

export const WIZARD_STEPS: StepMeta[] = [
  { id: 'personal', title: 'Personal', description: 'About you' },
  { id: 'lifestyle', title: 'Lifestyle', description: 'Daily habits' },
  { id: 'medical', title: 'Medical', description: 'Health history' },
  { id: 'review', title: 'Review', description: 'Confirm & submit' },
];

/** Field names owned by each step — used for per-step validation. */
export const STEP_FIELDS: Record<WizardStepId, readonly string[]> = {
  personal: ['actualAge', 'gender', 'heightCm', 'weightKg'],
  lifestyle: [
    'exerciseMinutes',
    'stepsPerDay',
    'sleepHours',
    'sleepQuality',
    'waterLiters',
    'smoking',
    'alcohol',
    'dietQuality',
    'stressLevel',
    'screenTimeHours',
    'sittingHours',
    'occupation',
    'activityLevel',
  ],
  medical: [
    'systolicBp',
    'diastolicBp',
    'diabetes',
    'heartDisease',
    'cholesterol',
    'fastingBloodSugar',
    'familyHistory',
  ],
  review: [],
} as const;

// ── Option sets for selects / radios ────────────────────────────────────────
export const GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
] as const;

export const SLEEP_QUALITY_OPTIONS = [
  { value: 'poor', label: 'Poor' },
  { value: 'fair', label: 'Fair' },
  { value: 'good', label: 'Good' },
  { value: 'excellent', label: 'Excellent' },
] as const;

export const DIET_QUALITY_OPTIONS = [
  { value: 'poor', label: 'Poor' },
  { value: 'average', label: 'Average' },
  { value: 'good', label: 'Good' },
  { value: 'excellent', label: 'Excellent' },
] as const;

export const SMOKING_OPTIONS = [
  { value: 'none', label: 'Never' },
  { value: 'former', label: 'Former' },
  { value: 'light', label: 'Light' },
  { value: 'heavy', label: 'Heavy' },
] as const;

export const ALCOHOL_OPTIONS = [
  { value: 'none', label: 'None' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'heavy', label: 'Heavy' },
] as const;

export const ACTIVITY_OPTIONS = [
  { value: 'sedentary', label: 'Sedentary' },
  { value: 'light', label: 'Light' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'active', label: 'Active' },
  { value: 'athlete', label: 'Athlete' },
] as const;

export const OCCUPATION_OPTIONS = [
  { value: 'desk', label: 'Desk / office' },
  { value: 'mixed', label: 'Mixed' },
  { value: 'active', label: 'On my feet' },
  { value: 'manual', label: 'Manual labour' },
] as const;

export const DIABETES_OPTIONS = [
  { value: 'none', label: 'None' },
  { value: 'prediabetes', label: 'Prediabetes' },
  { value: 'type1', label: 'Type 1' },
  { value: 'type2', label: 'Type 2' },
] as const;

export const CHOLESTEROL_OPTIONS = [
  { value: 'unknown', label: 'Not sure' },
  { value: 'normal', label: 'Normal' },
  { value: 'borderline', label: 'Borderline' },
  { value: 'high', label: 'High' },
] as const;

/** Sensible starting values so the wizard opens with a coherent draft. */
export const DEFAULT_VALUES = {
  actualAge: 30,
  gender: 'male',
  heightCm: 175,
  weightKg: 72,
  exerciseMinutes: 30,
  stepsPerDay: 7000,
  sleepHours: 7,
  sleepQuality: 'good',
  waterLiters: 2,
  smoking: 'none',
  alcohol: 'none',
  dietQuality: 'good',
  stressLevel: 4,
  screenTimeHours: 4,
  sittingHours: 8,
  occupation: 'desk',
  activityLevel: 'moderate',
  systolicBp: undefined,
  diastolicBp: undefined,
  diabetes: 'none',
  heartDisease: false,
  cholesterol: 'unknown',
  fastingBloodSugar: undefined,
  familyHistory: { heartDisease: false, diabetes: false, hypertension: false },
} as const;
