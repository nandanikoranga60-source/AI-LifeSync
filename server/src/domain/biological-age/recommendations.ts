import type { BiologicalAgeScorer } from './ports';
import type { BiologicalAgeInput, Recommendation } from './types';

/**
 * Personalized recommendation generator.
 *
 * For each modifiable habit we build a hypothetical input with ONLY that habit
 * improved, re-score it, and measure the biological-year impact. This keeps the
 * estimated impact perfectly consistent with the scoring engine — if the engine
 * (or a future ML model) changes, the impacts update automatically.
 */

type SingleFix = {
  factorKey: string;
  title: string;
  /** Returns an improved copy, or null if this habit is already good. */
  apply: (input: BiologicalAgeInput) => BiologicalAgeInput | null;
  detail: (input: BiologicalAgeInput) => string;
};

const FIXES: SingleFix[] = [
  {
    factorKey: 'sleep',
    title: 'Improve your sleep',
    apply: (i) =>
      i.sleepHours >= 7 && i.sleepHours <= 9 && (i.sleepQuality === 'good' || i.sleepQuality === 'excellent')
        ? null
        : { ...i, sleepHours: 7.5, sleepQuality: 'good' },
    detail: (i) => `Aim for 7.5 h of good-quality sleep (currently ${i.sleepHours} h · ${i.sleepQuality}).`,
  },
  {
    factorKey: 'exercise',
    title: 'Move more each day',
    apply: (i) => (i.exerciseMinutes >= 30 ? null : { ...i, exerciseMinutes: 30 }),
    detail: (i) => `Build toward 30 active minutes a day (currently ${i.exerciseMinutes} min).`,
  },
  {
    factorKey: 'steps',
    title: 'Hit a daily step goal',
    apply: (i) => (i.stepsPerDay >= 8000 ? null : { ...i, stepsPerDay: 8000 }),
    detail: (i) => `Walk toward 8,000 steps a day (currently ${i.stepsPerDay.toLocaleString('en-US')}).`,
  },
  {
    factorKey: 'diet',
    title: 'Upgrade your nutrition',
    apply: (i) => (i.dietQuality === 'good' || i.dietQuality === 'excellent' ? null : { ...i, dietQuality: 'good' }),
    detail: (i) => `Shift toward whole foods (diet currently rated "${i.dietQuality}").`,
  },
  {
    factorKey: 'stress',
    title: 'Lower your stress',
    apply: (i) => (i.stressLevel <= 4 ? null : { ...i, stressLevel: 3 }),
    detail: (i) => `Bring perceived stress toward 3/10 (currently ${i.stressLevel}/10).`,
  },
  {
    factorKey: 'water',
    title: 'Hydrate a little more',
    apply: (i) => (i.waterLiters >= 2 ? null : { ...i, waterLiters: 2.5 }),
    detail: (i) => `Drink ~2.5 L of water a day (currently ${i.waterLiters} L).`,
  },
  {
    factorKey: 'smoking',
    title: 'Stop smoking',
    apply: (i) => (i.smoking === 'none' ? null : { ...i, smoking: 'former' }),
    detail: () => 'Quitting is the single biggest change you can make.',
  },
  {
    factorKey: 'alcohol',
    title: 'Cut back on alcohol',
    apply: (i) => (i.alcohol === 'none' || i.alcohol === 'moderate' ? null : { ...i, alcohol: 'moderate' }),
    detail: () => 'Bring alcohol down to a moderate level or less.',
  },
  {
    factorKey: 'sitting',
    title: 'Break up sitting time',
    apply: (i) => (i.sittingHours <= 8 ? null : { ...i, sittingHours: 8 }),
    detail: (i) => `Stand and move hourly to cut sitting toward 8 h (currently ${i.sittingHours} h).`,
  },
  {
    factorKey: 'screenTime',
    title: 'Reduce screen time',
    apply: (i) => (i.screenTimeHours <= 4 ? null : { ...i, screenTimeHours: 3 }),
    detail: (i) => `Trim recreational screens toward 3 h, especially before bed (currently ${i.screenTimeHours} h).`,
  },
  {
    factorKey: 'bmi',
    title: 'Reach a healthier weight',
    apply: (i) => {
      const heightM = i.heightCm / 100;
      const bmi = i.weightKg / (heightM * heightM);
      if (bmi < 25) return null;
      const targetWeight = 24.5 * heightM * heightM; // top of healthy range
      return { ...i, weightKg: Math.max(targetWeight, i.weightKg - 6) };
    },
    detail: (i) => {
      const heightM = i.heightCm / 100;
      const healthyMax = Math.round(24.9 * heightM * heightM);
      const toLose = Math.max(0, Math.round(i.weightKg - healthyMax));
      return `Losing about ${toLose} kg brings you into the healthy BMI range.`;
    },
  },
];

const priorityOf = (impact: number): Recommendation['priority'] =>
  impact <= -2 ? 'high' : impact <= -0.8 ? 'medium' : 'low';

/**
 * Generate recommendations ranked by estimated biological-age improvement.
 * `impact` is negative (years shaved off) because it lowers biological age.
 */
export async function generateRecommendations(
  input: BiologicalAgeInput,
  scorer: BiologicalAgeScorer,
): Promise<Recommendation[]> {
  // Collect every applicable single-habit fix, then score the baseline plus all
  // improved profiles in ONE batched call so an ML scorer needs a single
  // round-trip regardless of how many fixes apply.
  const applicable = FIXES.map((fix) => ({ fix, improved: fix.apply(input) })).filter(
    (candidate): candidate is { fix: SingleFix; improved: BiologicalAgeInput } =>
      candidate.improved !== null,
  );

  const scores = await scorer.scoreMany([input, ...applicable.map((c) => c.improved)]);
  // Measured against the RAW net delta (not the clamped biological age) so each
  // factor's true year value shows through — consistent with the factor breakdown.
  const baseline = scores[0]!.netDeltaYears;

  const recs: Recommendation[] = [];
  applicable.forEach(({ fix }, i) => {
    const newDelta = scores[i + 1]!.netDeltaYears;
    const impact = Math.round((newDelta - baseline) * 10) / 10;
    if (impact >= -0.1) return; // no meaningful benefit
    recs.push({
      factorKey: fix.factorKey,
      title: fix.title,
      detail: fix.detail(input),
      estimatedImpactYears: impact,
      priority: priorityOf(impact),
    });
  });

  // Biggest improvement first.
  recs.sort((a, b) => a.estimatedImpactYears - b.estimatedImpactYears);
  return recs;
}
