import type {
  BiologicalAgeScore,
  Recommendation,
  ScenarioProjection,
} from './types';

/**
 * AI-style narrative insight generator.
 *
 * Produces plain-language sentences explaining the result: where the person
 * stands today, what is driving their biological age, and how the scenarios
 * diverge over time. Kept rule-based and deterministic so it always matches the
 * numbers on screen; a future LLM-backed generator could implement the same
 * "score + scenarios + recommendations → strings" contract.
 */

const yearsWord = (n: number): string => `${n} year${n === 1 ? '' : 's'}`;

function pointAt(scenario: ScenarioProjection, yearOffset: number): number {
  return scenario.points.find((p) => p.yearOffset === yearOffset)?.biologicalAge ?? scenario.points[0]!.biologicalAge;
}

export function generateInsights(
  score: BiologicalAgeScore,
  scenarios: ScenarioProjection[],
  recommendations: Recommendation[],
): string[] {
  const insights: string[] = [];

  // 1. Where they stand today.
  const delta = score.yearsDelta;
  if (delta >= 1) {
    insights.push(
      `Your biological age is about ${score.biologicalAge} — roughly ${yearsWord(Math.round(delta))} older than your actual age of ${score.actualAge}.`,
    );
  } else if (delta <= -1) {
    insights.push(
      `Your biological age is about ${score.biologicalAge} — roughly ${yearsWord(Math.abs(Math.round(delta)))} younger than your actual age of ${score.actualAge}. Excellent.`,
    );
  } else {
    insights.push(`Your biological age of ${score.biologicalAge} is right about your actual age of ${score.actualAge}.`);
  }

  // 2. Biggest contributors (top aging factors).
  const agingFactors = score.factors.filter((f) => f.impact === 'aging').slice(0, 3);
  if (agingFactors.length > 0) {
    insights.push(`The biggest contributors right now are ${agingFactors.map((f) => f.label.toLowerCase()).join(', ')}.`);
  }

  // 3. Current-lifestyle projection at +5.
  const current = scenarios.find((s) => s.key === 'current');
  const improved = scenarios.find((s) => s.key === 'improved');
  const optimized = scenarios.find((s) => s.key === 'optimized');
  if (current) {
    insights.push(
      `If nothing changes, your projected biological age in 5 years is about ${pointAt(current, 5)}, and ${pointAt(current, 20)} in 20 years.`,
    );
  }

  // 4. The upside of changing.
  if (current && improved) {
    const diff5 = Math.round((pointAt(current, 5) - pointAt(improved, 5)) * 10) / 10;
    if (diff5 > 0) {
      insights.push(
        `Improving your habits could make you about ${yearsWord(diff5)} biologically younger in 5 years than staying on your current path.`,
      );
    }
  }
  if (current && optimized) {
    const diff20 = Math.round((pointAt(current, 20) - pointAt(optimized, 20)) * 10) / 10;
    if (diff20 > 0) {
      insights.push(`Over 20 years, an optimized lifestyle separates from your current path by about ${yearsWord(diff20)}.`);
    }
  }

  // 5. Highest-leverage single change.
  const top = recommendations[0];
  if (top && top.estimatedImpactYears <= -0.5) {
    insights.push(
      `Your highest-leverage single change: ${top.title.toLowerCase()} — an estimated ${top.estimatedImpactYears} biological years.`,
    );
  }

  return insights;
}
