/**
 * Biological Age Projection — client types.
 *
 * The response interfaces MIRROR the backend API contract exactly
 * (server/src/application/biological-age/mappers/biological-age.mapper.ts).
 * The request/input types mirror the domain input
 * (server/src/domain/biological-age/types.ts).
 */

// ── Enums (mirror the server) ────────────────────────────────────────────────
export type Gender = 'male' | 'female' | 'other';
export type SleepQuality = 'poor' | 'fair' | 'good' | 'excellent';
export type DietQuality = 'poor' | 'average' | 'good' | 'excellent';
export type SmokingStatus = 'none' | 'former' | 'light' | 'heavy';
export type AlcoholUse = 'none' | 'moderate' | 'heavy';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'athlete';
export type OccupationType = 'desk' | 'mixed' | 'active' | 'manual';
export type CholesterolStatus = 'normal' | 'borderline' | 'high' | 'unknown';
export type DiabetesStatus = 'none' | 'prediabetes' | 'type1' | 'type2';

export interface FamilyHistory {
  heartDisease: boolean;
  diabetes: boolean;
  hypertension: boolean;
}

/** The assessment payload sent to POST /api/biological-age/project. */
export interface BiologicalAgeInput {
  // Personal
  actualAge: number;
  gender: Gender;
  heightCm: number;
  weightKg: number;
  // Lifestyle
  exerciseMinutes: number;
  stepsPerDay: number;
  sleepHours: number;
  sleepQuality: SleepQuality;
  waterLiters: number;
  smoking: SmokingStatus;
  alcohol: AlcoholUse;
  dietQuality: DietQuality;
  stressLevel: number;
  screenTimeHours: number;
  sittingHours: number;
  occupation: OccupationType;
  activityLevel: ActivityLevel;
  // Medical
  systolicBp?: number;
  diastolicBp?: number;
  diabetes: DiabetesStatus;
  heartDisease: boolean;
  cholesterol: CholesterolStatus;
  fastingBloodSugar?: number;
  familyHistory: FamilyHistory;
}

// ── Response contract (mirror the mapper) ───────────────────────────────────
export interface ScenarioHorizons {
  fiveYears: number;
  tenYears: number;
  twentyYears: number;
}

export interface Driver {
  factor: string;
  /** Signed years: positive ages you, negative is protective. */
  impact: number;
  direction: 'increase' | 'decrease';
  detail: string;
  explanation: string;
}

export interface RecommendationItem {
  title: string;
  detail: string;
  /** Negative = biological years gained back if applied. */
  estimatedGain: number;
  priority: 'high' | 'medium' | 'low';
}

export interface BiologicalAgeResult {
  chronologicalAge: number;
  currentBiologicalAge: number;
  healthScore: number;
  difference: number;
  bmi: number;
  bmiCategory: string;
  scenarios: {
    currentLifestyle: ScenarioHorizons;
    improvedLifestyle: ScenarioHorizons;
    optimizedLifestyle: ScenarioHorizons;
  };
  drivers: Driver[];
  recommendations: RecommendationItem[];
  insights: string[];
  disclaimer: string;
}

/**
 * A projection source. Both the local engine and the API implement this, so the
 * UI depends only on the shape — the engine can be swapped for API-only logic
 * without any UI change.
 */
export type ProjectionSource = (input: BiologicalAgeInput) => BiologicalAgeResult;

export type WizardStepId = 'personal' | 'lifestyle' | 'medical' | 'review';
