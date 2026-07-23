/**
 * Wellness Age estimator (domain model).
 *
 * Estimates a lifestyle-based "wellness age" — how old a person's daily habits
 * suggest their body behaves, relative to their actual age. This is an
 * educational estimate, NOT a clinical biological-age measurement or diagnosis.
 *
 * The model is intentionally transparent: each lifestyle factor contributes a
 * signed number of years (positive = ages you, negative = protective), so every
 * result can be explained factor by factor. Weights are informed by broad public-
 * health guidance (BMI ranges, sleep 7–9h, activity, BP/'glucose thresholds) and
 * are heuristic — not fitted to any individual's clinical outcome.
 */

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'athlete';
export type DietQuality = 'poor' | 'average' | 'good' | 'excellent';
export type SmokingStatus = 'none' | 'former' | 'light' | 'heavy';
export type AlcoholUse = 'none' | 'moderate' | 'heavy';

export interface WellnessAgeInput {
  actualAge: number;
  heightCm: number;
  weightKg: number;
  sleepHours: number;
  activityLevel: ActivityLevel;
  waterLiters: number;
  dietQuality: DietQuality;
  /** Perceived stress, 1 (very low) – 10 (very high). */
  stressLevel: number;
  smoking: SmokingStatus;
  alcohol: AlcoholUse;
  systolicBp?: number;
  diastolicBp?: number;
  /** Fasting blood glucose in mg/dL. */
  fastingBloodSugar?: number;
}

export interface FactorContribution {
  factor: string;
  /** Short human-readable detail, e.g. "27.8 · overweight". */
  detail: string;
  /** Signed years: positive ages you, negative is protective. */
  deltaYears: number;
  impact: 'protective' | 'neutral' | 'aging';
  explanation: string;
}

export interface WellnessAgeResult {
  actualAge: number;
  wellnessAge: number;
  /** wellnessAge - actualAge (negative means younger than actual). */
  yearsDelta: number;
  bmi: number;
  bmiCategory: string;
  /** Overall lifestyle health score, 0–100 (higher is better). */
  healthScore: number;
  factors: FactorContribution[];
  summary: string;
  disclaimer: string;
}

const DISCLAIMER =
  'This is an educational, lifestyle-based estimate — not a clinical biological age, diagnosis, or medical advice. Talk to a healthcare professional about your health.';

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const round1 = (value: number): number => Math.round(value * 10) / 10;

function impactOf(deltaYears: number): FactorContribution['impact'] {
  if (deltaYears <= -0.25) return 'protective';
  if (deltaYears >= 0.25) return 'aging';
  return 'neutral';
}

function bmiCategory(bmi: number): string {
  if (bmi < 18.5) return 'underweight';
  if (bmi < 25) return 'healthy';
  if (bmi < 30) return 'overweight';
  if (bmi < 35) return 'obese I';
  return 'obese II+';
}

function bmiContribution(bmi: number): FactorContribution {
  const category = bmiCategory(bmi);
  const delta =
    bmi < 18.5 ? 1.5 : bmi < 25 ? -1 : bmi < 30 ? 2 : bmi < 35 ? 4 : 6;
  const explanation =
    delta <= 0
      ? 'A BMI in the healthy range supports a lower wellness age.'
      : bmi < 18.5
        ? 'A low BMI can carry its own health risks.'
        : 'A higher BMI is linked to added cardiometabolic strain over time.';
  return { factor: 'Body mass index', detail: `${round1(bmi)} · ${category}`, deltaYears: delta, impact: impactOf(delta), explanation };
}

function sleepContribution(hours: number): FactorContribution {
  let delta: number;
  let detail: string;
  if (hours >= 7 && hours <= 9) {
    delta = -1;
    detail = `${round1(hours)} hours · ideal`;
  } else if ((hours >= 6 && hours < 7) || (hours > 9 && hours <= 10)) {
    delta = 1;
    detail = `${round1(hours)} hours · slightly off`;
  } else if ((hours >= 5 && hours < 6) || hours > 10) {
    delta = 2.5;
    detail = `${round1(hours)} hours · suboptimal`;
  } else {
    delta = 4;
    detail = `${round1(hours)} hours · too little`;
  }
  return {
    factor: 'Sleep',
    detail,
    deltaYears: delta,
    impact: impactOf(delta),
    explanation:
      delta <= 0
        ? '7–9 hours of sleep helps recovery, metabolism and mood.'
        : 'Consistently missing the 7–9 hour range strains recovery over time.',
  };
}

const ACTIVITY_DELTA: Record<ActivityLevel, number> = {
  athlete: -3,
  active: -2,
  moderate: -0.5,
  light: 1,
  sedentary: 3,
};

function activityContribution(level: ActivityLevel): FactorContribution {
  const delta = ACTIVITY_DELTA[level];
  return {
    factor: 'Physical activity',
    detail: level,
    deltaYears: delta,
    impact: impactOf(delta),
    explanation:
      delta <= 0
        ? 'Regular movement is one of the strongest protective habits.'
        : 'More regular activity would meaningfully lower your wellness age.',
  };
}

function waterContribution(liters: number): FactorContribution {
  const delta = liters >= 2 ? -0.5 : liters >= 1.2 ? 0 : 1;
  return {
    factor: 'Hydration',
    detail: `${round1(liters)} litres per day`,
    deltaYears: delta,
    impact: impactOf(delta),
    explanation:
      delta <= 0
        ? 'Good hydration supports circulation and energy.'
        : 'Drinking a little more water each day is an easy win.',
  };
}

const DIET_DELTA: Record<DietQuality, number> = {
  excellent: -2,
  good: -0.5,
  average: 1,
  poor: 3,
};

function dietContribution(quality: DietQuality): FactorContribution {
  const delta = DIET_DELTA[quality];
  return {
    factor: 'Nutrition',
    detail: quality,
    deltaYears: delta,
    impact: impactOf(delta),
    explanation:
      delta <= 0
        ? 'A whole-food, balanced diet protects long-term health.'
        : 'Shifting toward whole foods and fewer ultra-processed meals helps.',
  };
}

function stressContribution(stress: number): FactorContribution {
  const delta = round1((clamp(stress, 1, 10) - 4) * 0.6);
  return {
    factor: 'Stress',
    detail: `${clamp(stress, 1, 10)}/10`,
    deltaYears: delta,
    impact: impactOf(delta),
    explanation:
      delta <= 0
        ? 'Lower day-to-day stress is protective for heart and mind.'
        : 'Chronic high stress accelerates wear on the body over time.',
  };
}

const SMOKING_DELTA: Record<SmokingStatus, number> = {
  none: 0,
  former: 1,
  light: 4,
  heavy: 8,
};

function smokingContribution(status: SmokingStatus): FactorContribution {
  const delta = SMOKING_DELTA[status];
  return {
    factor: 'Smoking',
    detail: status,
    deltaYears: delta,
    impact: impactOf(delta),
    explanation:
      status === 'none'
        ? 'Not smoking is one of the biggest protective choices.'
        : status === 'former'
          ? 'Quitting already reduces risk — it keeps improving with time.'
          : 'Smoking is among the strongest accelerators of biological wear.',
  };
}

const ALCOHOL_DELTA: Record<AlcoholUse, number> = {
  none: 0,
  moderate: 0.5,
  heavy: 3,
};

function alcoholContribution(use: AlcoholUse): FactorContribution {
  const delta = ALCOHOL_DELTA[use];
  return {
    factor: 'Alcohol',
    detail: use,
    deltaYears: delta,
    impact: impactOf(delta),
    explanation:
      use === 'none'
        ? 'Little or no alcohol supports liver, sleep and heart health.'
        : use === 'moderate'
          ? 'Keeping alcohol modest limits its long-term cost.'
          : 'Heavy drinking adds significant long-term strain.',
  };
}

function bloodPressureContribution(
  systolic?: number,
  diastolic?: number,
): FactorContribution | null {
  if (systolic === undefined && diastolic === undefined) return null;
  const sys = systolic ?? 0;
  const dia = diastolic ?? 0;
  let delta: number;
  let label: string;
  if (sys >= 140 || dia >= 90) {
    delta = 4;
    label = 'stage 2';
  } else if (sys >= 130 || dia >= 80) {
    delta = 2;
    label = 'stage 1';
  } else if (sys >= 120) {
    delta = 0.5;
    label = 'elevated';
  } else {
    delta = -0.5;
    label = 'normal';
  }
  return {
    factor: 'Blood pressure',
    detail: `${sys || '—'}/${dia || '—'} · ${label}`,
    deltaYears: delta,
    impact: impactOf(delta),
    explanation:
      delta <= 0
        ? 'Blood pressure in the normal range protects your arteries.'
        : 'Elevated blood pressure adds cardiovascular strain over time.',
  };
}

function bloodSugarContribution(fasting?: number): FactorContribution | null {
  if (fasting === undefined) return null;
  let delta: number;
  let label: string;
  if (fasting >= 126) {
    delta = 4;
    label = 'diabetic range';
  } else if (fasting >= 100) {
    delta = 2;
    label = 'pre-diabetic';
  } else {
    delta = -0.5;
    label = 'normal';
  }
  return {
    factor: 'Blood sugar',
    detail: `${fasting} milligrams per decilitre · ${label}`,
    deltaYears: delta,
    impact: impactOf(delta),
    explanation:
      delta <= 0
        ? 'Fasting glucose in range reflects healthy metabolism.'
        : 'Elevated fasting glucose signals added metabolic risk.',
  };
}

/** Compute the wellness-age estimate for a set of lifestyle inputs. */
export function estimateWellnessAge(input: WellnessAgeInput): WellnessAgeResult {
  const heightM = input.heightCm / 100;
  const bmi = input.weightKg / (heightM * heightM);

  const factors: FactorContribution[] = [
    bmiContribution(bmi),
    sleepContribution(input.sleepHours),
    activityContribution(input.activityLevel),
    waterContribution(input.waterLiters),
    dietContribution(input.dietQuality),
    stressContribution(input.stressLevel),
    smokingContribution(input.smoking),
    alcoholContribution(input.alcohol),
  ];

  const bp = bloodPressureContribution(input.systolicBp, input.diastolicBp);
  if (bp) factors.push(bp);
  const sugar = bloodSugarContribution(input.fastingBloodSugar);
  if (sugar) factors.push(sugar);

  const totalDelta = factors.reduce((sum, f) => sum + f.deltaYears, 0);

  const wellnessAge = clamp(
    Math.round(input.actualAge + totalDelta),
    Math.max(18, Math.round(input.actualAge - 15)),
    input.actualAge + 30,
  );
  const yearsDelta = wellnessAge - input.actualAge;
  const healthScore = clamp(Math.round(82 - totalDelta * 2.2), 5, 99);

  // Order factors by biggest absolute impact for display.
  factors.sort((a, b) => Math.abs(b.deltaYears) - Math.abs(a.deltaYears));

  const summary =
    yearsDelta <= -1
      ? `Your habits suggest a wellness age about ${Math.abs(yearsDelta)} year${Math.abs(yearsDelta) === 1 ? '' : 's'} younger than your actual age — keep it up.`
      : yearsDelta >= 1
        ? `Your habits suggest a wellness age about ${yearsDelta} year${yearsDelta === 1 ? '' : 's'} older than your actual age. A few changes below can close that gap.`
        : 'Your wellness age is right about your actual age. Small tweaks below can pull it younger.';

  return {
    actualAge: input.actualAge,
    wellnessAge,
    yearsDelta,
    bmi: round1(bmi),
    bmiCategory: bmiCategory(bmi),
    healthScore,
    factors,
    summary,
    disclaimer: DISCLAIMER,
  };
}
