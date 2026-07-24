import type { BiologicalAgeInput, ScenarioHorizons } from '../types';
import { score } from './scorer';
import { currentProfile, improvedProfile, optimizedProfile } from './scenarios';

/**
 * Client mirror of the server projection engine
 * (server/src/domain/biological-age/ProjectionEngine.ts).
 *
 *   bioAge(t) = (age + t) + offset(t)
 *   offset(t) = target + (offset0 − target)·e^(−t/τ) + (pace − 1)·t
 */

const HORIZONS = [0, 5, 10, 20] as const;
const TAU = 3;
const PACE_K = 0.01;
const round1 = (v: number) => Math.round(v * 10) / 10;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const paceFromDelta = (d: number) => clamp(1 + d * PACE_K, 0.8, 1.35);

export interface ScenarioTrajectory {
  points: { yearOffset: number; biologicalAge: number }[];
  horizons: ScenarioHorizons;
}

function project(input: BiologicalAgeInput, offset0: number, transform: (i: BiologicalAgeInput) => BiologicalAgeInput): ScenarioTrajectory {
  const age0 = input.actualAge;
  const target = score(transform(input)).biologicalAge - age0;
  const pace = paceFromDelta(target);
  const points = HORIZONS.map((t) => {
    const offset = target + (offset0 - target) * Math.exp(-t / TAU) + (pace - 1) * t;
    return { yearOffset: t, biologicalAge: round1(clamp(age0 + t + offset, age0 + t - 15, age0 + t + 40)) };
  });
  const at = (t: number) => points.find((p) => p.yearOffset === t)!.biologicalAge;
  return { points, horizons: { fiveYears: at(5), tenYears: at(10), twentyYears: at(20) } };
}

export function projectAll(input: BiologicalAgeInput) {
  const offset0 = score(input).biologicalAge - input.actualAge;
  return {
    current: project(input, offset0, currentProfile),
    improved: project(input, offset0, improvedProfile),
    optimized: project(input, offset0, optimizedProfile),
  };
}
