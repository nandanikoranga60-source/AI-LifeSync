import type { BiologicalAgeInput, BiologicalAgeResult, Driver } from '../types';
import { score } from './scorer';
import { projectAll } from './projection';
import { generateRecommendations } from './recommendations';

/**
 * Isolated client projection engine — the single public surface.
 *
 * `runLocalProjection` produces the SAME shape as the API response
 * (BiologicalAgeResult), so the UI treats local previews and the server result
 * interchangeably. To go API-only later, swap this function for a fetch — no UI
 * change (see useLiveProjection / useProjectBiologicalAge).
 */

const round1 = (v: number) => Math.round(v * 10) / 10;
const yearsWord = (n: number) => `${n} year${n === 1 ? '' : 's'}`;

const DISCLAIMER =
  'This is an educational, lifestyle-based projection — not a clinical biological age, diagnosis, or medical advice. Talk to a healthcare professional about your health.';

function buildInsights(
  s: ReturnType<typeof score>,
  scenarios: BiologicalAgeResult['scenarios'],
  recs: BiologicalAgeResult['recommendations'],
): string[] {
  const out: string[] = [];
  const delta = round1(s.biologicalAge - s.actualAge);
  if (delta >= 1) out.push(`Your biological age is about ${s.biologicalAge} — roughly ${yearsWord(Math.round(delta))} older than your actual age of ${s.actualAge}.`);
  else if (delta <= -1) out.push(`Your biological age is about ${s.biologicalAge} — roughly ${yearsWord(Math.abs(Math.round(delta)))} younger than your actual age of ${s.actualAge}. Excellent.`);
  else out.push(`Your biological age of ${s.biologicalAge} is right about your actual age of ${s.actualAge}.`);

  const aging = s.factors.filter((f) => f.impact === 'aging').slice(0, 3);
  if (aging.length) out.push(`The biggest contributors right now are ${aging.map((f) => f.label.toLowerCase()).join(', ')}.`);

  out.push(`If nothing changes, your projected biological age in 5 years is about ${scenarios.currentLifestyle.fiveYears}, and ${scenarios.currentLifestyle.twentyYears} in 20 years.`);

  const diff5 = round1(scenarios.currentLifestyle.fiveYears - scenarios.improvedLifestyle.fiveYears);
  if (diff5 > 0) out.push(`Improving your habits could make you about ${yearsWord(diff5)} biologically younger in 5 years than staying on your current path.`);

  const top = recs[0];
  if (top && top.estimatedGain <= -0.5) out.push(`Your highest-leverage single change: ${top.title.toLowerCase()} — an estimated ${top.estimatedGain} biological years.`);

  return out;
}

export function runLocalProjection(input: BiologicalAgeInput): BiologicalAgeResult {
  const s = score(input);
  const traj = projectAll(input);

  const scenarios: BiologicalAgeResult['scenarios'] = {
    currentLifestyle: traj.current.horizons,
    improvedLifestyle: traj.improved.horizons,
    optimizedLifestyle: traj.optimized.horizons,
  };

  const drivers: Driver[] = s.factors
    .filter((f) => f.impact !== 'neutral')
    .map((f) => ({
      factor: f.label,
      impact: f.deltaYears,
      direction: f.deltaYears >= 0 ? 'increase' : 'decrease',
      detail: f.detail,
      explanation: f.explanation,
    }));

  const recommendations = generateRecommendations(input);
  const insights = buildInsights(s, scenarios, recommendations);

  return {
    chronologicalAge: s.actualAge,
    currentBiologicalAge: s.biologicalAge,
    healthScore: s.healthScore,
    difference: round1(s.biologicalAge - s.actualAge),
    bmi: s.bmi,
    bmiCategory: s.bmiCategory,
    scenarios,
    drivers,
    recommendations,
    insights,
    disclaimer: DISCLAIMER,
  };
}
