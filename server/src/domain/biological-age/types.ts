/**
 * Biological Age Projection — shared domain types.
 *
 * This module estimates a lifestyle-based "biological age" and, more importantly,
 * PROJECTS how that biological age evolves over 5 / 10 / 20 years under three
 * lifestyle scenarios (current, improved, optimized). It is an educational
 * estimate — NOT a clinical biological-age measurement or medical diagnosis.
 *
 * The design is intentionally modular: a transparent, rule-based scorer produces
 * signed per-factor contributions, and a separate projection engine turns those
 * into forward-looking trajectories. The scorer sits behind a port
 * (see ./ports.ts) so it can later be replaced by a trained ML model with no
 * changes to the projection engine or the API layer.
 */

export type Gender = 'male' | 'female' | 'other';
export type SleepQuality = 'poor' | 'fair' | 'good' | 'excellent';
export type DietQuality = 'poor' | 'average' | 'good' | 'excellent';
export type SmokingStatus = 'none' | 'former' | 'light' | 'heavy';
export type AlcoholUse = 'none' | 'moderate' | 'heavy';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'athlete';
/** How physically demanding the person's job / typical day is. */
export type OccupationType = 'desk' | 'mixed' | 'active' | 'manual';
export type CholesterolStatus = 'normal' | 'borderline' | 'high' | 'unknown';
export type DiabetesStatus = 'none' | 'prediabetes' | 'type1' | 'type2';

/** Conditions a person may have a first-degree family history of. */
export interface FamilyHistory {
  heartDisease: boolean;
  diabetes: boolean;
  hypertension: boolean;
}

/**
 * Full assessment input. Personal + lifestyle + medical.
 * BMI is intentionally NOT part of the input — it is derived from height/weight.
 */
export interface BiologicalAgeInput {
  // Personal
  actualAge: number;
  gender: Gender;
  heightCm: number;
  weightKg: number;

  // Lifestyle
  /** Minutes of intentional exercise per day. */
  exerciseMinutes: number;
  /** Average steps per day. */
  stepsPerDay: number;
  sleepHours: number;
  sleepQuality: SleepQuality;
  waterLiters: number;
  smoking: SmokingStatus;
  alcohol: AlcoholUse;
  dietQuality: DietQuality;
  /** Perceived stress, 1 (very low) – 10 (very high). */
  stressLevel: number;
  /** Recreational screen time (hours/day). */
  screenTimeHours: number;
  /** Hours spent sitting per day. */
  sittingHours: number;
  occupation: OccupationType;
  activityLevel: ActivityLevel;

  // Medical
  systolicBp?: number;
  diastolicBp?: number;
  diabetes: DiabetesStatus;
  heartDisease: boolean;
  cholesterol: CholesterolStatus;
  /** Fasting blood glucose in mg/dL. */
  fastingBloodSugar?: number;
  familyHistory: FamilyHistory;
}

export type FactorImpact = 'protective' | 'neutral' | 'aging';

/** A single lifestyle/medical factor's signed contribution to biological age. */
export interface FactorContribution {
  /** Stable machine key, e.g. "sleep" — used to map recommendations back to factors. */
  key: string;
  /** Human-readable label, e.g. "Sleep". */
  label: string;
  /** Short detail, e.g. "6.0 h · slightly short". */
  detail: string;
  /** Signed years: positive ages you, negative is protective. */
  deltaYears: number;
  impact: FactorImpact;
  explanation: string;
}

/** The point-in-time score for a set of inputs (today, before any projection). */
export interface BiologicalAgeScore {
  actualAge: number;
  biologicalAge: number;
  /** biologicalAge - actualAge (negative = younger than chronological). */
  yearsDelta: number;
  bmi: number;
  bmiCategory: string;
  /** Overall lifestyle health score, 0–100 (higher is better). */
  healthScore: number;
  /** Net signed years across all factors (the raw "offset"). */
  netDeltaYears: number;
  factors: FactorContribution[];
}

export type ScenarioKey = 'current' | 'improved' | 'optimized';

/** A single projected point on a scenario's trajectory. */
export interface ProjectionPoint {
  /** Years from today: 0, 5, 10, 20. */
  yearOffset: number;
  /** Chronological age at that horizon. */
  chronologicalAge: number;
  /** Projected biological age at that horizon. */
  biologicalAge: number;
}

/** One full scenario trajectory. */
export interface ScenarioProjection {
  key: ScenarioKey;
  label: string;
  description: string;
  points: ProjectionPoint[];
}

/** A single actionable recommendation with an estimated biological-age impact. */
export interface Recommendation {
  /** Factor key this recommendation targets. */
  factorKey: string;
  title: string;
  detail: string;
  /** Estimated change in biological years if applied (negative = improvement). */
  estimatedImpactYears: number;
  priority: 'high' | 'medium' | 'low';
}

/** The complete result returned to the API/client. */
export interface BiologicalAgeProjectionResult {
  score: BiologicalAgeScore;
  scenarios: ScenarioProjection[];
  recommendations: Recommendation[];
  insights: string[];
  disclaimer: string;
}
