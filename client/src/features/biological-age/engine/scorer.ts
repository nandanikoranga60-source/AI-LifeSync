import type {
  ActivityLevel,
  BiologicalAgeInput,
  DietQuality,
  OccupationType,
  SleepQuality,
} from '../types';

/**
 * Client MIRROR of the server scorer
 * (server/src/domain/biological-age/RuleBasedBiologicalAgeScorer.ts).
 * Identical weights so live "what-if" previews match the official API result.
 *
 * ⚠️ Isolated on purpose: the UI never imports this directly — it goes through
 * ../engine/index.ts (ProjectionSource). If the server weights change, update
 * these to match, or swap the source for API-only logic with no UI change.
 */

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const round1 = (v: number) => Math.round(v * 10) / 10;

export type FactorImpact = 'protective' | 'neutral' | 'aging';
export interface Factor {
  key: string;
  label: string;
  detail: string;
  deltaYears: number;
  impact: FactorImpact;
  explanation: string;
}
export interface Score {
  actualAge: number;
  biologicalAge: number;
  bmi: number;
  bmiCategory: string;
  healthScore: number;
  netDeltaYears: number;
  factors: Factor[];
}

const impactOf = (d: number): FactorImpact => (d <= -0.25 ? 'protective' : d >= 0.25 ? 'aging' : 'neutral');

export function bmiCategory(bmi: number): string {
  if (bmi < 18.5) return 'underweight';
  if (bmi < 25) return 'healthy';
  if (bmi < 30) return 'overweight';
  if (bmi < 35) return 'obese I';
  return 'obese II+';
}

const SLEEP_QUALITY_DELTA: Record<SleepQuality, number> = { poor: 1.5, fair: 0.5, good: -0.5, excellent: -1 };
const ACTIVITY_DELTA: Record<ActivityLevel, number> = { athlete: -3, active: -2, moderate: -0.5, light: 1, sedentary: 3 };
const DIET_DELTA: Record<DietQuality, number> = { excellent: -2, good: -0.5, average: 1, poor: 3 };
const OCCUPATION_DELTA: Record<OccupationType, number> = { desk: 0.8, mixed: 0, active: -0.5, manual: -0.3 };
const SMOKING_DELTA: Record<string, number> = { none: 0, former: 1, light: 4, heavy: 8 };
const ALCOHOL_DELTA: Record<string, number> = { none: 0, moderate: 0.5, heavy: 3 };

const mk = (key: string, label: string, detail: string, deltaYears: number, explanation: string): Factor => ({
  key,
  label,
  detail,
  deltaYears: round1(deltaYears),
  impact: impactOf(deltaYears),
  explanation,
});

export function score(input: BiologicalAgeInput): Score {
  const m = input.heightCm / 100;
  const bmi = input.weightKg / (m * m);
  const cat = bmiCategory(bmi);

  const factors: Factor[] = [];

  const bmiDelta = bmi < 18.5 ? 1.5 : bmi < 25 ? -1 : bmi < 30 ? 2 : bmi < 35 ? 4 : 6;
  factors.push(mk('bmi', 'Body mass index', `${round1(bmi)} · ${cat}`, bmiDelta,
    bmiDelta <= 0 ? 'A BMI in the healthy range supports a lower biological age.' : 'A higher BMI is linked to added cardiometabolic strain over time.'));

  const h = input.sleepHours;
  const durDelta = h >= 7 && h <= 9 ? -1 : (h >= 6 && h < 7) || (h > 9 && h <= 10) ? 1 : (h >= 5 && h < 6) || h > 10 ? 2.5 : 4;
  const sleepDelta = durDelta + SLEEP_QUALITY_DELTA[input.sleepQuality];
  factors.push(mk('sleep', 'Sleep', `${round1(h)} h · ${input.sleepQuality}`, sleepDelta,
    sleepDelta <= 0 ? '7–9 hours of restorative sleep supports recovery, metabolism and mood.' : 'Consistently missing quality sleep strains recovery and accelerates ageing.'));

  factors.push(mk('activity', 'Physical activity', input.activityLevel, ACTIVITY_DELTA[input.activityLevel],
    ACTIVITY_DELTA[input.activityLevel] <= 0 ? 'Regular movement is one of the strongest protective habits.' : 'More regular activity would meaningfully lower your biological age.'));

  const ex = input.exerciseMinutes;
  const exDelta = ex >= 45 ? -1.5 : ex >= 30 ? -1 : ex >= 15 ? 0 : ex >= 5 ? 1 : 2;
  factors.push(mk('exercise', 'Daily exercise', `${Math.round(ex)} min/day`, exDelta,
    exDelta <= 0 ? 'Hitting ~30+ active minutes a day protects heart, muscle and brain.' : 'Building toward 30 active minutes a day is a high-leverage change.'));

  const st = input.stepsPerDay;
  const stepDelta = st >= 10000 ? -1.5 : st >= 8000 ? -1 : st >= 5000 ? 0 : st >= 3000 ? 1 : 2;
  factors.push(mk('steps', 'Daily steps', `${st.toLocaleString('en-US')} steps`, stepDelta,
    stepDelta <= 0 ? 'A high daily step count lowers all-cause mortality risk.' : 'Adding a daily walk toward 8,000 steps pays off quickly.'));

  const waterDelta = input.waterLiters >= 2 ? -0.5 : input.waterLiters >= 1.2 ? 0 : 1;
  factors.push(mk('water', 'Hydration', `${round1(input.waterLiters)} L/day`, waterDelta,
    waterDelta <= 0 ? 'Good hydration supports circulation and energy.' : 'Drinking a little more water each day is an easy win.'));

  factors.push(mk('diet', 'Nutrition', input.dietQuality, DIET_DELTA[input.dietQuality],
    DIET_DELTA[input.dietQuality] <= 0 ? 'A whole-food, balanced diet protects long-term health.' : 'Shifting toward whole foods and fewer ultra-processed meals helps.'));

  const stressDelta = round1((clamp(input.stressLevel, 1, 10) - 4) * 0.6);
  factors.push(mk('stress', 'Stress', `${clamp(input.stressLevel, 1, 10)}/10`, stressDelta,
    stressDelta <= 0 ? 'Lower day-to-day stress is protective for heart and mind.' : 'Chronic high stress accelerates wear on the body over time.'));

  const scr = input.screenTimeHours;
  const screenDelta = scr <= 2 ? -0.3 : scr <= 4 ? 0.3 : scr <= 6 ? 1 : 2;
  factors.push(mk('screenTime', 'Screen time', `${round1(scr)} h/day`, screenDelta,
    screenDelta <= 0 ? 'Limited recreational screen time supports sleep and activity.' : 'High screen time crowds out sleep and movement — trimming it helps.'));

  const sit = input.sittingHours;
  const sittingDelta = sit <= 5 ? -0.3 : sit <= 8 ? 0.8 : sit <= 11 ? 1.8 : 3;
  factors.push(mk('sitting', 'Sedentary time', `${round1(sit)} h/day sitting`, sittingDelta,
    sittingDelta <= 0 ? 'Breaking up sitting keeps metabolism and circulation healthy.' : 'Prolonged sitting is an independent risk — stand and move hourly.'));

  factors.push(mk('occupation', 'Occupation', input.occupation, OCCUPATION_DELTA[input.occupation],
    OCCUPATION_DELTA[input.occupation] <= 0 ? 'A more active workday keeps you moving by default.' : 'A desk-bound job means your movement has to come from deliberate habits.'));

  factors.push(mk('smoking', 'Smoking', input.smoking, SMOKING_DELTA[input.smoking] ?? 0,
    input.smoking === 'none' ? 'Not smoking is one of the biggest protective choices.' : input.smoking === 'former' ? 'Quitting already reduces risk — it keeps improving with time.' : 'Smoking is among the strongest accelerators of biological ageing.'));

  factors.push(mk('alcohol', 'Alcohol', input.alcohol, ALCOHOL_DELTA[input.alcohol] ?? 0,
    input.alcohol === 'none' ? 'Little or no alcohol supports liver, sleep and heart health.' : input.alcohol === 'moderate' ? 'Keeping alcohol modest limits its long-term cost.' : 'Heavy drinking adds significant long-term strain.'));

  // Optional medical factors
  if (input.systolicBp !== undefined || input.diastolicBp !== undefined) {
    const sys = input.systolicBp ?? 0;
    const dia = input.diastolicBp ?? 0;
    const [bpDelta, label] = sys >= 140 || dia >= 90 ? [4, 'stage 2'] : sys >= 130 || dia >= 80 ? [2, 'stage 1'] : sys >= 120 ? [0.5, 'elevated'] : [-0.5, 'normal'];
    factors.push(mk('bloodPressure', 'Blood pressure', `${sys || '—'}/${dia || '—'} · ${label}`, bpDelta as number,
      (bpDelta as number) <= 0 ? 'Blood pressure in the normal range protects your arteries.' : 'Elevated blood pressure adds cardiovascular strain over time.'));
  }

  {
    const STATUS_DELTA: Record<string, number> = { none: 0, prediabetes: 2, type1: 3, type2: 4 };
    let dDelta = STATUS_DELTA[input.diabetes] ?? 0;
    let detail: string = input.diabetes;
    if (input.diabetes === 'none' && input.fastingBloodSugar !== undefined) {
      const f = input.fastingBloodSugar;
      if (f >= 126) { dDelta = 4; detail = `fasting ${f} mg/dL · diabetic range`; }
      else if (f >= 100) { dDelta = 2; detail = `fasting ${f} mg/dL · pre-diabetic`; }
      else { dDelta = -0.5; detail = `fasting ${f} mg/dL · normal`; }
    }
    if (!(dDelta === 0 && input.diabetes === 'none' && input.fastingBloodSugar === undefined)) {
      factors.push(mk('diabetes', 'Blood sugar', detail, dDelta,
        dDelta <= 0 ? 'Healthy glucose metabolism reflects lower metabolic risk.' : 'Elevated blood sugar signals added metabolic strain over time.'));
    }
  }

  if (input.cholesterol !== 'unknown') {
    const cDelta = input.cholesterol === 'high' ? 2.5 : input.cholesterol === 'borderline' ? 1 : -0.5;
    factors.push(mk('cholesterol', 'Cholesterol', input.cholesterol, cDelta,
      cDelta <= 0 ? 'A healthy lipid profile protects your arteries.' : 'Elevated cholesterol contributes to arterial plaque over time.'));
  }

  if (input.heartDisease) {
    factors.push(mk('heartDisease', 'Heart disease', 'diagnosed', 5, 'An existing cardiovascular condition raises biological age; managing it closely matters most.'));
  }

  {
    const fh = input.familyHistory;
    const count = Number(fh.heartDisease) + Number(fh.diabetes) + Number(fh.hypertension);
    if (count > 0) {
      const labels = [fh.heartDisease && 'heart disease', fh.diabetes && 'diabetes', fh.hypertension && 'hypertension'].filter(Boolean);
      factors.push(mk('familyHistory', 'Family history', labels.join(', '), count * 0.8, 'Genetics you cannot change, but a known family history makes your controllable habits matter even more.'));
    }
  }

  const netDeltaYears = round1(factors.reduce((s, f) => s + f.deltaYears, 0));
  const biologicalAge = round1(clamp(input.actualAge + netDeltaYears, Math.max(18, input.actualAge - 15), input.actualAge + 30));
  const healthScore = clamp(Math.round(82 - netDeltaYears * 2), 5, 99);
  factors.sort((a, b) => Math.abs(b.deltaYears) - Math.abs(a.deltaYears));

  return { actualAge: input.actualAge, biologicalAge, bmi: round1(bmi), bmiCategory: cat, healthScore, netDeltaYears, factors };
}
