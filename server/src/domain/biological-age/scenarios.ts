import type { BiologicalAgeInput } from './types';

/**
 * Scenario habit profiles.
 *
 * Each scenario is a TRANSFORM of the user's real input. We re-score the
 * transformed profile to learn its sustained biological-age delta, which the
 * projection engine then uses as that scenario's steady-state target. Personal,
 * non-modifiable fields (age, gender, height, existing diagnoses, family history)
 * are always preserved — only controllable habits change.
 *
 * - `current`   : the user's real habits, unchanged.
 * - `improved`  : realistic, sustainable upgrades most people could reach.
 * - `optimized` : the healthiest realistic version of these habits.
 */

const raise = (v: number, floor: number): number => Math.max(v, floor);
const lower = (v: number, ceil: number): number => Math.min(v, ceil);

export function currentProfile(input: BiologicalAgeInput): BiologicalAgeInput {
  return input;
}

export function improvedProfile(input: BiologicalAgeInput): BiologicalAgeInput {
  return {
    ...input,
    exerciseMinutes: raise(input.exerciseMinutes, 30),
    stepsPerDay: raise(input.stepsPerDay, 8000),
    sleepHours: input.sleepHours >= 7 && input.sleepHours <= 9 ? input.sleepHours : 7.5,
    sleepQuality: input.sleepQuality === 'poor' ? 'good' : input.sleepQuality === 'fair' ? 'good' : input.sleepQuality,
    waterLiters: raise(input.waterLiters, 2),
    dietQuality: input.dietQuality === 'poor' ? 'good' : input.dietQuality === 'average' ? 'good' : input.dietQuality,
    stressLevel: lower(input.stressLevel, 5),
    screenTimeHours: lower(input.screenTimeHours, 4),
    sittingHours: lower(input.sittingHours, 8),
    activityLevel:
      input.activityLevel === 'sedentary' || input.activityLevel === 'light' ? 'moderate' : input.activityLevel,
    smoking: input.smoking === 'none' ? 'none' : 'former',
    alcohol: input.alcohol === 'heavy' ? 'moderate' : input.alcohol,
  };
}

export function optimizedProfile(input: BiologicalAgeInput): BiologicalAgeInput {
  return {
    ...input,
    exerciseMinutes: raise(input.exerciseMinutes, 45),
    stepsPerDay: raise(input.stepsPerDay, 10000),
    sleepHours: 8,
    sleepQuality: input.sleepQuality === 'excellent' ? 'excellent' : 'good',
    waterLiters: raise(input.waterLiters, 2.5),
    dietQuality: input.dietQuality === 'excellent' ? 'excellent' : 'good',
    stressLevel: lower(input.stressLevel, 3),
    screenTimeHours: lower(input.screenTimeHours, 2),
    sittingHours: lower(input.sittingHours, 6),
    activityLevel: input.activityLevel === 'athlete' ? 'athlete' : 'active',
    smoking: input.smoking === 'none' ? 'none' : 'former',
    alcohol: input.alcohol === 'none' ? 'none' : input.alcohol === 'heavy' ? 'moderate' : input.alcohol,
  };
}
