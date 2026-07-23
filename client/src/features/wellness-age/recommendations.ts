import {
  Activity,
  Droplets,
  Footprints,
  HeartPulse,
  Moon,
  Salad,
  Scale,
  Sparkles,
  Wind,
  Wine,
  CircleSlash,
  type LucideIcon,
} from 'lucide-react';
import type { WellnessAgeResult } from './types';

export interface Recommendation {
  icon: LucideIcon;
  factor: string;
  action: string;
}

const PLAYBOOK: Record<string, { icon: LucideIcon; action: string }> = {
  'Physical activity': { icon: Footprints, action: 'Add two 20-minute brisk walks to your week to start.' },
  Sleep: { icon: Moon, action: 'Aim for a consistent 7–9 hour sleep window, even on weekends.' },
  Nutrition: { icon: Salad, action: 'Swap one processed meal a day for whole foods and vegetables.' },
  'Body mass index': { icon: Scale, action: 'Small, steady changes to movement and diet move this most.' },
  Stress: { icon: Wind, action: 'Try 5 minutes of slow breathing or a short walk when stress spikes.' },
  Smoking: { icon: CircleSlash, action: 'Quitting is the single biggest win — consider a support program.' },
  Alcohol: { icon: Wine, action: 'Add a few alcohol-free days each week to lighten the load.' },
  Hydration: { icon: Droplets, action: 'Keep a bottle nearby and aim for about 2 litres a day.' },
  'Blood pressure': { icon: HeartPulse, action: 'Reduce sodium and discuss your blood pressure with a clinician.' },
  'Blood sugar': { icon: Activity, action: 'Limit refined carbs and discuss your glucose with a clinician.' },
};

/** Turn the worst (aging) factors into a few concrete, kind recommendations. */
export function buildRecommendations(result: WellnessAgeResult, max = 3): Recommendation[] {
  const aging = result.factors
    .filter((f) => f.impact === 'aging')
    .sort((a, b) => b.deltaYears - a.deltaYears)
    .slice(0, max);

  if (aging.length === 0) {
    return [
      {
        icon: Sparkles,
        factor: 'Keep it up',
        action: 'Your habits are already protective — maintain your routine and re-check monthly.',
      },
    ];
  }

  return aging.map((f) => ({
    icon: PLAYBOOK[f.factor]?.icon ?? Sparkles,
    factor: f.factor,
    action: PLAYBOOK[f.factor]?.action ?? 'Small, consistent improvements here will help most.',
  }));
}
