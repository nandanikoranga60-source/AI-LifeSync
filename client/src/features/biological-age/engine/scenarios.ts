import type { BiologicalAgeInput } from '../types';

/**
 * Client mirror of server scenario transforms
 * (server/src/domain/biological-age/scenarios.ts). Non-modifiable fields are
 * preserved; only controllable habits change.
 */

const raise = (v: number, floor: number) => Math.max(v, floor);
const lower = (v: number, ceil: number) => Math.min(v, ceil);

export const currentProfile = (i: BiologicalAgeInput): BiologicalAgeInput => i;

export const improvedProfile = (i: BiologicalAgeInput): BiologicalAgeInput => ({
  ...i,
  exerciseMinutes: raise(i.exerciseMinutes, 30),
  stepsPerDay: raise(i.stepsPerDay, 8000),
  sleepHours: i.sleepHours >= 7 && i.sleepHours <= 9 ? i.sleepHours : 7.5,
  sleepQuality: i.sleepQuality === 'poor' || i.sleepQuality === 'fair' ? 'good' : i.sleepQuality,
  waterLiters: raise(i.waterLiters, 2),
  dietQuality: i.dietQuality === 'poor' || i.dietQuality === 'average' ? 'good' : i.dietQuality,
  stressLevel: lower(i.stressLevel, 5),
  screenTimeHours: lower(i.screenTimeHours, 4),
  sittingHours: lower(i.sittingHours, 8),
  activityLevel: i.activityLevel === 'sedentary' || i.activityLevel === 'light' ? 'moderate' : i.activityLevel,
  smoking: i.smoking === 'none' ? 'none' : 'former',
  alcohol: i.alcohol === 'heavy' ? 'moderate' : i.alcohol,
});

export const optimizedProfile = (i: BiologicalAgeInput): BiologicalAgeInput => ({
  ...i,
  exerciseMinutes: raise(i.exerciseMinutes, 45),
  stepsPerDay: raise(i.stepsPerDay, 10000),
  sleepHours: 8,
  sleepQuality: i.sleepQuality === 'excellent' ? 'excellent' : 'good',
  waterLiters: raise(i.waterLiters, 2.5),
  dietQuality: i.dietQuality === 'excellent' ? 'excellent' : 'good',
  stressLevel: lower(i.stressLevel, 3),
  screenTimeHours: lower(i.screenTimeHours, 2),
  sittingHours: lower(i.sittingHours, 6),
  activityLevel: i.activityLevel === 'athlete' ? 'athlete' : 'active',
  smoking: i.smoking === 'none' ? 'none' : 'former',
  alcohol: i.alcohol === 'none' ? 'none' : i.alcohol === 'heavy' ? 'moderate' : i.alcohol,
});
