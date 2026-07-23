import type { ActivityLevel, AlcoholUse, DietQuality, SmokingStatus, WellnessAgeInput } from './types';

/**
 * Client-side MIRROR of the server wellness-age model
 * (server/src/domain/wellness/WellnessAge.ts). It uses the identical weights so
 * the live Habit Simulator and Health Timeline can recompute instantly in the
 * browser and stay consistent with the official API result.
 *
 * ⚠️ If the server weights change, update these to match.
 */
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const round1 = (v: number) => Math.round(v * 10) / 10;

function bmiDelta(bmi: number): number {
  return bmi < 18.5 ? 1.5 : bmi < 25 ? -1 : bmi < 30 ? 2 : bmi < 35 ? 4 : 6;
}
function sleepDelta(hours: number): number {
  if (hours >= 7 && hours <= 9) return -1;
  if ((hours >= 6 && hours < 7) || (hours > 9 && hours <= 10)) return 1;
  if ((hours >= 5 && hours < 6) || hours > 10) return 2.5;
  return 4;
}
const ACTIVITY_DELTA: Record<ActivityLevel, number> = {
  athlete: -3,
  active: -2,
  moderate: -0.5,
  light: 1,
  sedentary: 3,
};
function waterDelta(liters: number): number {
  return liters >= 2 ? -0.5 : liters >= 1.2 ? 0 : 1;
}
const DIET_DELTA: Record<DietQuality, number> = { excellent: -2, good: -0.5, average: 1, poor: 3 };
function stressDelta(stress: number): number {
  return round1((clamp(stress, 1, 10) - 4) * 0.6);
}
const SMOKING_DELTA: Record<SmokingStatus, number> = { none: 0, former: 1, light: 4, heavy: 8 };
const ALCOHOL_DELTA: Record<AlcoholUse, number> = { none: 0, moderate: 0.5, heavy: 3 };
function bpDelta(sys?: number, dia?: number): number {
  if (sys === undefined && dia === undefined) return 0;
  const s = sys ?? 0;
  const d = dia ?? 0;
  if (s >= 140 || d >= 90) return 4;
  if (s >= 130 || d >= 80) return 2;
  if (s >= 120) return 0.5;
  return -0.5;
}
function sugarDelta(fasting?: number): number {
  if (fasting === undefined) return 0;
  if (fasting >= 126) return 4;
  if (fasting >= 100) return 2;
  return -0.5;
}

export interface Simulation {
  wellnessAge: number;
  healthScore: number;
  totalDelta: number;
  yearsDelta: number;
}

/** Recompute the wellness age for an input — identical math to the server. */
export function simulate(input: WellnessAgeInput): Simulation {
  const heightM = input.heightCm / 100;
  const bmi = input.weightKg / (heightM * heightM);

  const totalDelta =
    bmiDelta(bmi) +
    sleepDelta(input.sleepHours) +
    ACTIVITY_DELTA[input.activityLevel] +
    waterDelta(input.waterLiters) +
    DIET_DELTA[input.dietQuality] +
    stressDelta(input.stressLevel) +
    SMOKING_DELTA[input.smoking] +
    ALCOHOL_DELTA[input.alcohol] +
    bpDelta(input.systolicBp, input.diastolicBp) +
    sugarDelta(input.fastingBloodSugar);

  const wellnessAge = clamp(
    Math.round(input.actualAge + totalDelta),
    Math.max(18, Math.round(input.actualAge - 15)),
    input.actualAge + 30,
  );

  return {
    wellnessAge,
    healthScore: clamp(Math.round(82 - totalDelta * 2.2), 5, 99),
    totalDelta,
    yearsDelta: wellnessAge - input.actualAge,
  };
}

export const ACTIVITY_ORDER: ActivityLevel[] = ['sedentary', 'light', 'moderate', 'active', 'athlete'];
export const DIET_ORDER: DietQuality[] = ['poor', 'average', 'good', 'excellent'];

/**
 * Build an "ideal habits" version of an input — used to project the best-case
 * wellness age in the Health Timeline. Only habits the user can realistically
 * change are improved; age/height are left alone.
 */
export function idealizeInput(input: WellnessAgeInput): WellnessAgeInput {
  return {
    ...input,
    sleepHours: 8,
    activityLevel: input.activityLevel === 'athlete' ? 'athlete' : 'active',
    waterLiters: Math.max(input.waterLiters, 2.5),
    dietQuality: input.dietQuality === 'excellent' ? 'excellent' : 'good',
    stressLevel: Math.min(input.stressLevel, 3),
    smoking: input.smoking === 'none' ? 'none' : 'former',
    alcohol: input.alcohol === 'none' ? 'none' : 'moderate',
  };
}
