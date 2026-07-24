import type {
  BiologicalAgeProjectionResult,
  ScenarioKey,
  ScenarioProjection,
} from '../../../domain/biological-age/types';

/**
 * Response mapper: domain result → the public API contract.
 *
 * This is the ONLY place that knows the wire shape, so the domain stays free of
 * transport concerns and the contract can evolve independently of the engine.
 * A future ML-backed scorer produces the same domain result, so this mapper — and
 * therefore the API contract — is unaffected.
 */

export interface ScenarioHorizons {
  fiveYears: number;
  tenYears: number;
  twentyYears: number;
}

export interface DriverDto {
  factor: string;
  /** Signed years: positive ages you, negative is protective. */
  impact: number;
  direction: 'increase' | 'decrease';
  detail: string;
  explanation: string;
}

export interface RecommendationDto {
  title: string;
  detail: string;
  /** Negative = biological years gained back if applied. */
  estimatedGain: number;
  priority: 'high' | 'medium' | 'low';
}

export interface BiologicalAgeResponse {
  chronologicalAge: number;
  currentBiologicalAge: number;
  healthScore: number;
  /** currentBiologicalAge − chronologicalAge (positive = older than actual). */
  difference: number;
  bmi: number;
  bmiCategory: string;
  scenarios: {
    currentLifestyle: ScenarioHorizons;
    improvedLifestyle: ScenarioHorizons;
    optimizedLifestyle: ScenarioHorizons;
  };
  drivers: DriverDto[];
  recommendations: RecommendationDto[];
  insights: string[];
  disclaimer: string;
}

const round1 = (v: number): number => Math.round(v * 10) / 10;

function horizonsOf(scenario: ScenarioProjection): ScenarioHorizons {
  const at = (t: number): number =>
    scenario.points.find((p) => p.yearOffset === t)?.biologicalAge ?? scenario.points[0]!.biologicalAge;
  return { fiveYears: at(5), tenYears: at(10), twentyYears: at(20) };
}

export function toBiologicalAgeResponse(result: BiologicalAgeProjectionResult): BiologicalAgeResponse {
  const { score, scenarios, recommendations, insights, disclaimer } = result;

  const byKey = (key: ScenarioKey): ScenarioProjection =>
    scenarios.find((s) => s.key === key) ?? scenarios[0]!;

  return {
    chronologicalAge: score.actualAge,
    currentBiologicalAge: score.biologicalAge,
    healthScore: score.healthScore,
    difference: round1(score.biologicalAge - score.actualAge),
    bmi: score.bmi,
    bmiCategory: score.bmiCategory,
    scenarios: {
      currentLifestyle: horizonsOf(byKey('current')),
      improvedLifestyle: horizonsOf(byKey('improved')),
      optimizedLifestyle: horizonsOf(byKey('optimized')),
    },
    // "Drivers" = factors that actually move the needle (skip neutral ones).
    drivers: score.factors
      .filter((f) => f.impact !== 'neutral')
      .map((f) => ({
        factor: f.label,
        impact: f.deltaYears,
        direction: f.deltaYears >= 0 ? 'increase' : 'decrease',
        detail: f.detail,
        explanation: f.explanation,
      })),
    recommendations: recommendations.map((r) => ({
      title: r.title,
      detail: r.detail,
      estimatedGain: r.estimatedImpactYears,
      priority: r.priority,
    })),
    insights,
    disclaimer,
  };
}
