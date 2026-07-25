import type { BiologicalAgeScorer } from './ports';
import type {
  ActivityLevel,
  BiologicalAgeInput,
  BiologicalAgeScore,
  DietQuality,
  FactorContribution,
  FactorImpact,
  OccupationType,
  SleepQuality,
} from './types';

/**
 * Transparent, rule-based biological-age scorer.
 *
 * Each lifestyle/medical factor contributes a signed number of years (positive
 * ages you, negative is protective), so every result can be explained factor by
 * factor. Weights are heuristic — informed by broad public-health guidance
 * (BMI ranges, 7–9h sleep, ≥150 min/week activity, BP/glucose thresholds, the
 * outsized cost of smoking) — and are NOT fitted to individual clinical outcomes.
 *
 * Implements {@link BiologicalAgeScorer}; a trained ML model can replace it later.
 */

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));
const round1 = (v: number): number => Math.round(v * 10) / 10;

function impactOf(deltaYears: number): FactorImpact {
  if (deltaYears <= -0.25) return 'protective';
  if (deltaYears >= 0.25) return 'aging';
  return 'neutral';
}

function bmiCategory(bmi: number): string {
  if (bmi < 18.5) return 'underweight';
  if (bmi < 25) return 'healthy';
  if (bmi < 30) return 'overweight';
  if (bmi < 35) return 'obese I';
  return 'obese II+';
}

// ---- Individual factor calculators -----------------------------------------

function bmiFactor(bmi: number): FactorContribution {
  const category = bmiCategory(bmi);
  const delta = bmi < 18.5 ? 1.5 : bmi < 25 ? -1 : bmi < 30 ? 2 : bmi < 35 ? 4 : 6;
  return {
    key: 'bmi',
    label: 'Body mass index',
    detail: `${round1(bmi)} · ${category}`,
    deltaYears: delta,
    impact: impactOf(delta),
    explanation:
      delta <= 0
        ? 'A BMI in the healthy range supports a lower biological age.'
        : bmi < 18.5
          ? 'A low BMI can carry its own health risks.'
          : 'A higher BMI is linked to added cardiometabolic strain over time.',
  };
}

function sleepFactor(hours: number, quality: SleepQuality): FactorContribution {
  let delta: number;
  let durationNote: string;
  if (hours >= 7 && hours <= 9) {
    delta = -1;
    durationNote = 'ideal duration';
  } else if ((hours >= 6 && hours < 7) || (hours > 9 && hours <= 10)) {
    delta = 1;
    durationNote = 'slightly off';
  } else if ((hours >= 5 && hours < 6) || hours > 10) {
    delta = 2.5;
    durationNote = 'suboptimal';
  } else {
    delta = 4;
    durationNote = 'too little';
  }
  // Quality modifies duration: good sleep partly rescues short nights; poor sleep
  // erodes the benefit of adequate duration.
  const QUALITY_DELTA: Record<SleepQuality, number> = { poor: 1.5, fair: 0.5, good: -0.5, excellent: -1 };
  delta += QUALITY_DELTA[quality];
  return {
    key: 'sleep',
    label: 'Sleep',
    detail: `${round1(hours)} h · ${quality} · ${durationNote}`,
    deltaYears: round1(delta),
    impact: impactOf(delta),
    explanation:
      delta <= 0
        ? '7–9 hours of restorative sleep supports recovery, metabolism and mood.'
        : 'Consistently missing quality sleep strains recovery and accelerates ageing.',
  };
}

const ACTIVITY_DELTA: Record<ActivityLevel, number> = {
  athlete: -3,
  active: -2,
  moderate: -0.5,
  light: 1,
  sedentary: 3,
};

function activityFactor(level: ActivityLevel): FactorContribution {
  const delta = ACTIVITY_DELTA[level];
  return {
    key: 'activity',
    label: 'Physical activity',
    detail: level,
    deltaYears: delta,
    impact: impactOf(delta),
    explanation:
      delta <= 0
        ? 'Regular movement is one of the strongest protective habits.'
        : 'More regular activity would meaningfully lower your biological age.',
  };
}

function exerciseFactor(minutes: number): FactorContribution {
  // ~30 min/day (≈150 min/week) is the protective threshold.
  const delta = minutes >= 45 ? -1.5 : minutes >= 30 ? -1 : minutes >= 15 ? 0 : minutes >= 5 ? 1 : 2;
  return {
    key: 'exercise',
    label: 'Daily exercise',
    detail: `${Math.round(minutes)} min/day`,
    deltaYears: delta,
    impact: impactOf(delta),
    explanation:
      delta <= 0
        ? 'Hitting ~30+ active minutes a day protects heart, muscle and brain.'
        : 'Building toward 30 active minutes a day is a high-leverage change.',
  };
}

function stepsFactor(steps: number): FactorContribution {
  const delta = steps >= 10000 ? -1.5 : steps >= 8000 ? -1 : steps >= 5000 ? 0 : steps >= 3000 ? 1 : 2;
  return {
    key: 'steps',
    label: 'Daily steps',
    detail: `${steps.toLocaleString('en-US')} steps`,
    deltaYears: delta,
    impact: impactOf(delta),
    explanation:
      delta <= 0
        ? 'A high daily step count lowers all-cause mortality risk.'
        : 'Adding a daily walk toward 8,000 steps pays off quickly.',
  };
}

function waterFactor(liters: number): FactorContribution {
  const delta = liters >= 2 ? -0.5 : liters >= 1.2 ? 0 : 1;
  return {
    key: 'water',
    label: 'Hydration',
    detail: `${round1(liters)} L/day`,
    deltaYears: delta,
    impact: impactOf(delta),
    explanation:
      delta <= 0
        ? 'Good hydration supports circulation and energy.'
        : 'Drinking a little more water each day is an easy win.',
  };
}

const DIET_DELTA: Record<DietQuality, number> = { excellent: -2, good: -0.5, average: 1, poor: 3 };

function dietFactor(quality: DietQuality): FactorContribution {
  const delta = DIET_DELTA[quality];
  return {
    key: 'diet',
    label: 'Nutrition',
    detail: quality,
    deltaYears: delta,
    impact: impactOf(delta),
    explanation:
      delta <= 0
        ? 'A whole-food, balanced diet protects long-term health.'
        : 'Shifting toward whole foods and fewer ultra-processed meals helps.',
  };
}

function stressFactor(stress: number): FactorContribution {
  const delta = round1((clamp(stress, 1, 10) - 4) * 0.6);
  return {
    key: 'stress',
    label: 'Stress',
    detail: `${clamp(stress, 1, 10)}/10`,
    deltaYears: delta,
    impact: impactOf(delta),
    explanation:
      delta <= 0
        ? 'Lower day-to-day stress is protective for heart and mind.'
        : 'Chronic high stress accelerates wear on the body over time.',
  };
}

function screenTimeFactor(hours: number): FactorContribution {
  const delta = hours <= 2 ? -0.3 : hours <= 4 ? 0.3 : hours <= 6 ? 1 : 2;
  return {
    key: 'screenTime',
    label: 'Screen time',
    detail: `${round1(hours)} h/day`,
    deltaYears: delta,
    impact: impactOf(delta),
    explanation:
      delta <= 0
        ? 'Limited recreational screen time supports sleep and activity.'
        : 'High screen time crowds out sleep and movement — trimming it helps.',
  };
}

function sittingFactor(hours: number): FactorContribution {
  const delta = hours <= 5 ? -0.3 : hours <= 8 ? 0.8 : hours <= 11 ? 1.8 : 3;
  return {
    key: 'sitting',
    label: 'Sedentary time',
    detail: `${round1(hours)} h/day sitting`,
    deltaYears: delta,
    impact: impactOf(delta),
    explanation:
      delta <= 0
        ? 'Breaking up sitting keeps metabolism and circulation healthy.'
        : 'Prolonged sitting is an independent risk — stand and move hourly.',
  };
}

const OCCUPATION_DELTA: Record<OccupationType, number> = { desk: 0.8, mixed: 0, active: -0.5, manual: -0.3 };

function occupationFactor(occupation: OccupationType): FactorContribution {
  const delta = OCCUPATION_DELTA[occupation];
  return {
    key: 'occupation',
    label: 'Occupation',
    detail: occupation,
    deltaYears: delta,
    impact: impactOf(delta),
    explanation:
      delta <= 0
        ? 'A more active workday keeps you moving by default.'
        : 'A desk-bound job means your movement has to come from deliberate habits.',
  };
}

const SMOKING_DELTA: Record<string, number> = { none: 0, former: 1, light: 4, heavy: 8 };

function smokingFactor(status: BiologicalAgeInput['smoking']): FactorContribution {
  const delta = SMOKING_DELTA[status] ?? 0;
  return {
    key: 'smoking',
    label: 'Smoking',
    detail: status,
    deltaYears: delta,
    impact: impactOf(delta),
    explanation:
      status === 'none'
        ? 'Not smoking is one of the biggest protective choices.'
        : status === 'former'
          ? 'Quitting already reduces risk — it keeps improving with time.'
          : 'Smoking is among the strongest accelerators of biological ageing.',
  };
}

const ALCOHOL_DELTA: Record<string, number> = { none: 0, moderate: 0.5, heavy: 3 };

function alcoholFactor(use: BiologicalAgeInput['alcohol']): FactorContribution {
  const delta = ALCOHOL_DELTA[use] ?? 0;
  return {
    key: 'alcohol',
    label: 'Alcohol',
    detail: use,
    deltaYears: delta,
    impact: impactOf(delta),
    explanation:
      use === 'none'
        ? 'Little or no alcohol supports liver, sleep and heart health.'
        : use === 'moderate'
          ? 'Keeping alcohol modest limits its long-term cost.'
          : 'Heavy drinking adds significant long-term strain.',
  };
}

function bloodPressureFactor(systolic?: number, diastolic?: number): FactorContribution | null {
  if (systolic === undefined && diastolic === undefined) return null;
  const sys = systolic ?? 0;
  const dia = diastolic ?? 0;
  let delta: number;
  let label: string;
  if (sys >= 140 || dia >= 90) {
    delta = 4;
    label = 'stage 2';
  } else if (sys >= 130 || dia >= 80) {
    delta = 2;
    label = 'stage 1';
  } else if (sys >= 120) {
    delta = 0.5;
    label = 'elevated';
  } else {
    delta = -0.5;
    label = 'normal';
  }
  return {
    key: 'bloodPressure',
    label: 'Blood pressure',
    detail: `${sys || '—'}/${dia || '—'} · ${label}`,
    deltaYears: delta,
    impact: impactOf(delta),
    explanation:
      delta <= 0
        ? 'Blood pressure in the normal range protects your arteries.'
        : 'Elevated blood pressure adds cardiovascular strain over time.',
  };
}

function diabetesFactor(status: BiologicalAgeInput['diabetes'], fasting?: number): FactorContribution | null {
  const STATUS_DELTA: Record<string, number> = { none: 0, prediabetes: 2, type1: 3, type2: 4 };
  let delta = STATUS_DELTA[status] ?? 0;
  let detail: string = status;
  // If no diagnosis but a fasting glucose is provided, infer from the reading.
  if (status === 'none' && fasting !== undefined) {
    if (fasting >= 126) {
      delta = 4;
      detail = `fasting ${fasting} mg/dL · diabetic range`;
    } else if (fasting >= 100) {
      delta = 2;
      detail = `fasting ${fasting} mg/dL · pre-diabetic`;
    } else {
      delta = -0.5;
      detail = `fasting ${fasting} mg/dL · normal`;
    }
  }
  if (delta === 0 && status === 'none' && fasting === undefined) return null;
  return {
    key: 'diabetes',
    label: 'Blood sugar',
    detail,
    deltaYears: delta,
    impact: impactOf(delta),
    explanation:
      delta <= 0
        ? 'Healthy glucose metabolism reflects lower metabolic risk.'
        : 'Elevated blood sugar signals added metabolic strain over time.',
  };
}

function cholesterolFactor(status: BiologicalAgeInput['cholesterol']): FactorContribution | null {
  if (status === 'unknown') return null;
  const delta = status === 'high' ? 2.5 : status === 'borderline' ? 1 : -0.5;
  return {
    key: 'cholesterol',
    label: 'Cholesterol',
    detail: status,
    deltaYears: delta,
    impact: impactOf(delta),
    explanation:
      delta <= 0
        ? 'A healthy lipid profile protects your arteries.'
        : 'Elevated cholesterol contributes to arterial plaque over time.',
  };
}

function heartDiseaseFactor(has: boolean): FactorContribution | null {
  if (!has) return null;
  return {
    key: 'heartDisease',
    label: 'Heart disease',
    detail: 'diagnosed',
    deltaYears: 5,
    impact: 'aging',
    explanation: 'An existing cardiovascular condition raises biological age; managing it closely matters most.',
  };
}

function familyHistoryFactor(input: BiologicalAgeInput): FactorContribution | null {
  const { heartDisease, diabetes, hypertension } = input.familyHistory;
  const count = Number(heartDisease) + Number(diabetes) + Number(hypertension);
  if (count === 0) return null;
  const labels = [
    heartDisease ? 'heart disease' : null,
    diabetes ? 'diabetes' : null,
    hypertension ? 'hypertension' : null,
  ].filter(Boolean);
  return {
    key: 'familyHistory',
    label: 'Family history',
    detail: labels.join(', '),
    deltaYears: round1(count * 0.8),
    impact: 'aging',
    explanation:
      'Genetics you cannot change, but a known family history makes your controllable habits matter even more.',
  };
}

export class RuleBasedBiologicalAgeScorer implements BiologicalAgeScorer {
  /** Async facade over the pure computation, satisfying {@link BiologicalAgeScorer}. */
  async score(input: BiologicalAgeInput): Promise<BiologicalAgeScore> {
    return this.computeScore(input);
  }

  /** Batch facade — scores every profile in-process (no I/O). */
  async scoreMany(inputs: BiologicalAgeInput[]): Promise<BiologicalAgeScore[]> {
    return inputs.map((input) => this.computeScore(input));
  }

  /** The transparent, synchronous rule-based scoring computation. */
  private computeScore(input: BiologicalAgeInput): BiologicalAgeScore {
    const heightM = input.heightCm / 100;
    const bmi = input.weightKg / (heightM * heightM);

    const factors: FactorContribution[] = [
      bmiFactor(bmi),
      sleepFactor(input.sleepHours, input.sleepQuality),
      activityFactor(input.activityLevel),
      exerciseFactor(input.exerciseMinutes),
      stepsFactor(input.stepsPerDay),
      waterFactor(input.waterLiters),
      dietFactor(input.dietQuality),
      stressFactor(input.stressLevel),
      screenTimeFactor(input.screenTimeHours),
      sittingFactor(input.sittingHours),
      occupationFactor(input.occupation),
      smokingFactor(input.smoking),
      alcoholFactor(input.alcohol),
    ];

    const optional = [
      bloodPressureFactor(input.systolicBp, input.diastolicBp),
      diabetesFactor(input.diabetes, input.fastingBloodSugar),
      cholesterolFactor(input.cholesterol),
      heartDiseaseFactor(input.heartDisease),
      familyHistoryFactor(input),
    ];
    for (const f of optional) if (f) factors.push(f);

    const netDeltaYears = round1(factors.reduce((sum, f) => sum + f.deltaYears, 0));

    const biologicalAge = round1(
      clamp(
        input.actualAge + netDeltaYears,
        Math.max(18, input.actualAge - 15),
        input.actualAge + 30,
      ),
    );
    const yearsDelta = round1(biologicalAge - input.actualAge);
    const healthScore = clamp(Math.round(82 - netDeltaYears * 2), 5, 99);

    // Show biggest absolute impact first.
    factors.sort((a, b) => Math.abs(b.deltaYears) - Math.abs(a.deltaYears));

    return {
      actualAge: input.actualAge,
      biologicalAge,
      yearsDelta,
      bmi: round1(bmi),
      bmiCategory: bmiCategory(bmi),
      healthScore,
      netDeltaYears,
      factors,
    };
  }
}
