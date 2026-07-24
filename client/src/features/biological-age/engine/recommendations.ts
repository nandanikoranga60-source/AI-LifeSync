import type { BiologicalAgeInput, RecommendationItem } from '../types';
import { score } from './scorer';

/**
 * Client mirror of the server recommendation generator
 * (server/src/domain/biological-age/recommendations.ts). Each fix is re-scored
 * against the raw net delta, so impacts match the factor breakdown.
 */

interface Fix {
  title: string;
  apply: (i: BiologicalAgeInput) => BiologicalAgeInput | null;
  detail: (i: BiologicalAgeInput) => string;
}

const FIXES: Fix[] = [
  {
    title: 'Improve your sleep',
    apply: (i) => (i.sleepHours >= 7 && i.sleepHours <= 9 && (i.sleepQuality === 'good' || i.sleepQuality === 'excellent') ? null : { ...i, sleepHours: 7.5, sleepQuality: 'good' }),
    detail: (i) => `Aim for 7.5 h of good-quality sleep (currently ${i.sleepHours} h · ${i.sleepQuality}).`,
  },
  {
    title: 'Move more each day',
    apply: (i) => (i.exerciseMinutes >= 30 ? null : { ...i, exerciseMinutes: 30 }),
    detail: (i) => `Build toward 30 active minutes a day (currently ${i.exerciseMinutes} min).`,
  },
  {
    title: 'Hit a daily step goal',
    apply: (i) => (i.stepsPerDay >= 8000 ? null : { ...i, stepsPerDay: 8000 }),
    detail: (i) => `Walk toward 8,000 steps a day (currently ${i.stepsPerDay.toLocaleString('en-US')}).`,
  },
  {
    title: 'Upgrade your nutrition',
    apply: (i) => (i.dietQuality === 'good' || i.dietQuality === 'excellent' ? null : { ...i, dietQuality: 'good' }),
    detail: (i) => `Shift toward whole foods (diet currently rated "${i.dietQuality}").`,
  },
  {
    title: 'Lower your stress',
    apply: (i) => (i.stressLevel <= 4 ? null : { ...i, stressLevel: 3 }),
    detail: (i) => `Bring perceived stress toward 3/10 (currently ${i.stressLevel}/10).`,
  },
  {
    title: 'Hydrate a little more',
    apply: (i) => (i.waterLiters >= 2 ? null : { ...i, waterLiters: 2.5 }),
    detail: (i) => `Drink ~2.5 L of water a day (currently ${i.waterLiters} L).`,
  },
  {
    title: 'Stop smoking',
    apply: (i) => (i.smoking === 'none' ? null : { ...i, smoking: 'former' }),
    detail: () => 'Quitting is the single biggest change you can make.',
  },
  {
    title: 'Cut back on alcohol',
    apply: (i) => (i.alcohol === 'none' || i.alcohol === 'moderate' ? null : { ...i, alcohol: 'moderate' }),
    detail: () => 'Bring alcohol down to a moderate level or less.',
  },
  {
    title: 'Break up sitting time',
    apply: (i) => (i.sittingHours <= 8 ? null : { ...i, sittingHours: 8 }),
    detail: (i) => `Stand and move hourly to cut sitting toward 8 h (currently ${i.sittingHours} h).`,
  },
  {
    title: 'Reduce screen time',
    apply: (i) => (i.screenTimeHours <= 4 ? null : { ...i, screenTimeHours: 3 }),
    detail: (i) => `Trim recreational screens toward 3 h, especially before bed (currently ${i.screenTimeHours} h).`,
  },
  {
    title: 'Reach a healthier weight',
    apply: (i) => {
      const heightM = i.heightCm / 100;
      const bmi = i.weightKg / (heightM * heightM);
      if (bmi < 25) return null;
      const targetWeight = 24.5 * heightM * heightM;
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

const priorityOf = (impact: number): RecommendationItem['priority'] => (impact <= -2 ? 'high' : impact <= -0.8 ? 'medium' : 'low');

export function generateRecommendations(input: BiologicalAgeInput): RecommendationItem[] {
  const baseline = score(input).netDeltaYears;
  const recs: RecommendationItem[] = [];
  for (const fix of FIXES) {
    const improved = fix.apply(input);
    if (!improved) continue;
    const impact = Math.round((score(improved).netDeltaYears - baseline) * 10) / 10;
    if (impact >= -0.1) continue;
    recs.push({ title: fix.title, detail: fix.detail(input), estimatedGain: impact, priority: priorityOf(impact) });
  }
  recs.sort((a, b) => a.estimatedGain - b.estimatedGain);
  return recs;
}
