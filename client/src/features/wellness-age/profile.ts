import type { Choice } from '@/components/ui/ChoiceGroup';
import type { SelectOption } from '@/components/ui/Select';
import type { FactorContribution, WellnessAgeResult } from './types';

/**
 * The full lifestyle/medical/mental profile collected by the onboarding.
 * Fields are stored as strings (form values); `familyHistory` is multi-select.
 *
 * IMPORTANT: only a subset of these fields feeds the existing wellness-age
 * prediction (see `profileToFormValues`). The remaining fields enrich the
 * upcoming Risk Analysis and AI Coach layers without changing the core model.
 */
export interface WellnessProfile {
  // Basic
  age: string;
  gender: string;
  heightCm: string;
  weightKg: string;
  // Lifestyle
  sleepHours: string;
  stressLevel: string;
  activityLevel: string;
  dietQuality: string;
  smoking: string;
  alcohol: string;
  screenTime: string;
  occupation: string;
  workShift: string;
  walking: string;
  waterLiters: string;
  // Medical
  systolicBp: string;
  diastolicBp: string;
  diabetes: string;
  heartDisease: string;
  familyHistory: string[];
  medications: string;
  // Mental wellness
  mood: string;
  energy: string;
  burnout: string;
  anxiety: string;
  meditation: string;
  socialActivity: string;
}

export const DEFAULT_PROFILE: WellnessProfile = {
  age: '30',
  gender: '',
  heightCm: '170',
  weightKg: '70',
  sleepHours: '7',
  stressLevel: '4',
  activityLevel: 'moderate',
  dietQuality: 'average',
  smoking: 'none',
  alcohol: 'none',
  screenTime: '4-6',
  occupation: 'desk',
  workShift: 'day',
  walking: '3-5',
  waterLiters: '2',
  systolicBp: '',
  diastolicBp: '',
  diabetes: 'no',
  heartDisease: 'no',
  familyHistory: [],
  medications: 'none',
  mood: 'good',
  energy: 'medium',
  burnout: 'mild',
  anxiety: 'low',
  meditation: 'never',
  socialActivity: 'sometimes',
};

// ── Options ────────────────────────────────────────────────────────
export const GENDER: Choice[] = [
  { value: 'female', label: 'Female', emoji: '♀' },
  { value: 'male', label: 'Male', emoji: '♂' },
  { value: 'other', label: 'Other', emoji: '⚧' },
];

export const ACTIVITY: SelectOption[] = [
  { value: 'sedentary', label: 'Sedentary — little exercise' },
  { value: 'light', label: 'Light — 1–2 days/week' },
  { value: 'moderate', label: 'Moderate — 3–4 days/week' },
  { value: 'active', label: 'Active — 5–6 days/week' },
  { value: 'athlete', label: 'Athlete — daily / intense' },
];
export const DIET: SelectOption[] = [
  { value: 'poor', label: 'Poor — mostly processed' },
  { value: 'average', label: 'Average — mixed' },
  { value: 'good', label: 'Good — mostly whole foods' },
  { value: 'excellent', label: 'Excellent — clean & balanced' },
];
export const SMOKING: SelectOption[] = [
  { value: 'none', label: 'Never' },
  { value: 'former', label: 'Former smoker' },
  { value: 'light', label: 'Light — occasional' },
  { value: 'heavy', label: 'Heavy — daily' },
];
export const ALCOHOL: SelectOption[] = [
  { value: 'none', label: 'None' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'heavy', label: 'Heavy' },
];
export const STRESS: SelectOption[] = [
  { value: '2', label: 'Rarely — I feel calm most days' },
  { value: '4', label: 'Sometimes — occasional stress' },
  { value: '6', label: 'Often — stressed many days' },
  { value: '8', label: 'Very often — stressed most days' },
  { value: '10', label: 'Constantly — I feel overwhelmed' },
];
export const SCREEN_TIME: SelectOption[] = [
  { value: '<2', label: 'Under 2 hours' },
  { value: '2-4', label: '2–4 hours' },
  { value: '4-6', label: '4–6 hours' },
  { value: '6-8', label: '6–8 hours' },
  { value: '8+', label: '8+ hours' },
];
export const OCCUPATION: SelectOption[] = [
  { value: 'desk', label: 'Desk / mostly sitting' },
  { value: 'standing', label: 'On my feet a lot' },
  { value: 'physical', label: 'Physically demanding' },
  { value: 'mixed', label: 'A mix' },
];
export const WORK_SHIFT: Choice[] = [
  { value: 'day', label: 'Day' },
  { value: 'evening', label: 'Evening' },
  { value: 'night', label: 'Night' },
  { value: 'rotating', label: 'Rotating' },
];
export const WALKING: SelectOption[] = [
  { value: '<3', label: 'Under 3,000 steps' },
  { value: '3-5', label: '3,000–5,000 steps' },
  { value: '5-8', label: '5,000–8,000 steps' },
  { value: '8-10', label: '8,000–10,000 steps' },
  { value: '10+', label: '10,000+ steps' },
];
export const DIABETES: Choice[] = [
  { value: 'no', label: 'No' },
  { value: 'prediabetes', label: 'Prediabetes' },
  { value: 'type2', label: 'Type 2' },
  { value: 'type1', label: 'Type 1' },
];
export const YES_NO: Choice[] = [
  { value: 'no', label: 'No' },
  { value: 'yes', label: 'Yes' },
];
export const FAMILY_HISTORY: Choice[] = [
  { value: 'diabetes', label: 'Diabetes' },
  { value: 'heart', label: 'Heart disease' },
  { value: 'hypertension', label: 'Hypertension' },
  { value: 'none', label: 'None known' },
];
export const MEDICATIONS: Choice[] = [
  { value: 'none', label: 'None' },
  { value: 'one-two', label: '1–2' },
  { value: 'three-plus', label: '3+' },
];
export const MOOD: Choice[] = [
  { value: 'low', label: 'Low', emoji: '😔' },
  { value: 'okay', label: 'Okay', emoji: '😐' },
  { value: 'good', label: 'Good', emoji: '🙂' },
  { value: 'great', label: 'Great', emoji: '😄' },
];
export const ENERGY: Choice[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];
export const BURNOUT: Choice[] = [
  { value: 'none', label: 'None' },
  { value: 'mild', label: 'Mild' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'severe', label: 'Severe' },
];
export const ANXIETY: Choice[] = [
  { value: 'low', label: 'Low' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'high', label: 'High' },
];
export const MEDITATION: Choice[] = [
  { value: 'never', label: 'Never' },
  { value: 'sometimes', label: 'Sometimes' },
  { value: 'daily', label: 'Daily' },
];
export const SOCIAL: Choice[] = [
  { value: 'rarely', label: 'Rarely' },
  { value: 'sometimes', label: 'Sometimes' },
  { value: 'often', label: 'Often' },
];

/** Map the rich profile onto the existing prediction API's form values. */
export function profileToFormValues(p: WellnessProfile): Record<string, string> {
  return {
    actualAge: p.age,
    heightCm: p.heightCm,
    weightKg: p.weightKg,
    sleepHours: p.sleepHours,
    activityLevel: p.activityLevel,
    waterLiters: p.waterLiters,
    dietQuality: p.dietQuality,
    stressLevel: p.stressLevel,
    smoking: p.smoking,
    alcohol: p.alcohol,
    systolicBp: p.systolicBp,
    diastolicBp: p.diastolicBp,
    fastingBloodSugar: '',
  };
}

// ── Derived insights (client-side, from the model's factor output) ──
export type Grade = 'A+' | 'A' | 'B' | 'C' | 'D';

export function scoreToGrade(score: number): Grade {
  if (score >= 90) return 'A+';
  if (score >= 80) return 'A';
  if (score >= 68) return 'B';
  if (score >= 52) return 'C';
  return 'D';
}

export interface WellnessInsights {
  grade: Grade;
  /** Rough, illustrative life-expectancy figure — not a real lifespan prediction. */
  lifeExpectancy: number;
  /** Estimated percentile vs. peers, derived from the health score. */
  percentile: number;
  positives: FactorContribution[];
  negatives: FactorContribution[];
  /** Years that could be removed by fixing every aging factor. */
  potentialYears: number;
  /** Best-case wellness age if all negatives were addressed. */
  potentialAge: number;
}

export function deriveInsights(result: WellnessAgeResult): WellnessInsights {
  const positives = result.factors
    .filter((f) => f.impact === 'protective')
    .sort((a, b) => a.deltaYears - b.deltaYears);
  const negatives = result.factors
    .filter((f) => f.impact === 'aging')
    .sort((a, b) => b.deltaYears - a.deltaYears);

  const potentialYears = Math.round(negatives.reduce((sum, f) => sum + f.deltaYears, 0));
  const potentialAge = Math.max(
    Math.round(result.actualAge - 12),
    result.wellnessAge - potentialYears,
  );

  const lifeExpectancy = Math.min(
    100,
    Math.max(60, Math.round(82 + (result.actualAge - result.wellnessAge) * 0.5)),
  );
  const percentile = Math.min(99, Math.max(5, Math.round(result.healthScore * 0.95)));

  return {
    grade: scoreToGrade(result.healthScore),
    lifeExpectancy,
    percentile,
    positives,
    negatives,
    potentialYears,
    potentialAge,
  };
}
