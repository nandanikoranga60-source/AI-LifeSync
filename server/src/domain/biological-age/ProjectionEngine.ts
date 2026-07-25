import type { BiologicalAgeScorer } from './ports';
import { currentProfile, improvedProfile, optimizedProfile } from './scenarios';
import type {
  BiologicalAgeInput,
  ProjectionPoint,
  ScenarioKey,
  ScenarioProjection,
} from './types';

/**
 * Future Projection Engine.
 *
 * Turns a point-in-time scorer into forward-looking biological-age trajectories
 * across three lifestyle scenarios. This is the "health investment simulator":
 * it shows how today's habits compound over 5 / 10 / 20 years.
 *
 * Model, per scenario s, at horizon t (years from today):
 *
 *   biologicalAge_s(t) = (age₀ + t) + offset_s(t)
 *   offset_s(t)        = target_s + (offset₀ − target_s)·e^(−t/τ) + (pace_s − 1)·t
 *
 * where
 *   offset₀   = the user's CURRENT net biological-age delta (same for all
 *               scenarios — nobody has changed their habits yet at t = 0).
 *   target_s  = the net delta of scenario s's habit profile (its sustainable
 *               steady state), obtained by re-scoring the transformed profile.
 *   pace_s    = annual ageing pace, derived from target_s. Healthy profiles tick
 *               slightly slower than 1 yr/yr; unhealthy ones faster.
 *   τ (TAU)   = recovery time-constant: how quickly the body moves from its
 *               current offset toward the scenario's sustainable offset.
 *
 * The exponential term produces the intuitive "reversal" effect — improved and
 * optimized habits pull biological age DOWN over the first years before it slowly
 * rises again, while the current scenario keeps climbing.
 */

/** Horizons projected, in years from today. */
export const HORIZONS = [0, 5, 10, 20] as const;

/** Recovery time-constant (years). Habits take a few years to fully "bank". */
const TAU = 3;

/** Maps a net delta (years) to an annual ageing pace, gently bounded. */
const PACE_K = 0.01;
const paceFromDelta = (delta: number): number => Math.min(1.35, Math.max(0.8, 1 + delta * PACE_K));

const round1 = (v: number): number => Math.round(v * 10) / 10;
const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));

const SCENARIO_META: Record<ScenarioKey, { label: string; description: string }> = {
  current: {
    label: 'Current lifestyle',
    description: 'If your habits stay exactly as they are today.',
  },
  improved: {
    label: 'Improved lifestyle',
    description: 'Realistic, sustainable upgrades most people can reach.',
  },
  optimized: {
    label: 'Optimized lifestyle',
    description: 'The healthiest realistic version of your habits.',
  },
};

/**
 * Build one scenario trajectory from its already-computed steady-state `target`
 * offset (biologicalAge − actualAge of the scenario profile). Pure math — no
 * scoring happens here, so every scenario's scores are fetched up front in a
 * single batch by {@link projectScenarios}.
 */
function projectScenario(
  key: ScenarioKey,
  age0: number,
  offset0: number,
  target: number,
): ScenarioProjection {
  const pace = paceFromDelta(target);

  const points: ProjectionPoint[] = HORIZONS.map((t) => {
    const offset = target + (offset0 - target) * Math.exp(-t / TAU) + (pace - 1) * t;
    // Bounded to a sane band around chronological age at each horizon.
    const biologicalAge = round1(clamp(age0 + t + offset, age0 + t - 15, age0 + t + 40));
    return {
      yearOffset: t,
      chronologicalAge: age0 + t,
      biologicalAge,
    };
  });

  return { key, ...SCENARIO_META[key], points };
}

/**
 * Build all three scenario trajectories for a set of inputs.
 *
 * All four profiles (the base input plus the three scenario transforms) are
 * scored in ONE batched {@link BiologicalAgeScorer.scoreMany} call, so an
 * ML-backed scorer needs a single round-trip for the whole projection.
 */
export async function projectScenarios(
  input: BiologicalAgeInput,
  scorer: BiologicalAgeScorer,
): Promise<ScenarioProjection[]> {
  const age0 = input.actualAge;
  const profiles = [
    input, // base — establishes offset₀
    currentProfile(input),
    improvedProfile(input),
    optimizedProfile(input),
  ];
  const [base, current, improved, optimized] = await scorer.scoreMany(profiles);

  // offset₀ is the CURRENT displayed delta — the shared t=0 start for every
  // scenario, and it matches the biological-age card exactly.
  const offset0 = base!.biologicalAge - age0;
  // Each target offset is the scenario profile's DISPLAYED delta, so trajectories
  // stay consistent with the biological-age card.
  return [
    projectScenario('current', age0, offset0, current!.biologicalAge - age0),
    projectScenario('improved', age0, offset0, improved!.biologicalAge - age0),
    projectScenario('optimized', age0, offset0, optimized!.biologicalAge - age0),
  ];
}
