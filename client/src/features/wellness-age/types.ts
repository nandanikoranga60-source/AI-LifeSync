export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'athlete';
export type DietQuality = 'poor' | 'average' | 'good' | 'excellent';
export type SmokingStatus = 'none' | 'former' | 'light' | 'heavy';
export type AlcoholUse = 'none' | 'moderate' | 'heavy';

export interface WellnessAgeInput {
  actualAge: number;
  heightCm: number;
  weightKg: number;
  sleepHours: number;
  activityLevel: ActivityLevel;
  waterLiters: number;
  dietQuality: DietQuality;
  stressLevel: number;
  smoking: SmokingStatus;
  alcohol: AlcoholUse;
  systolicBp?: number;
  diastolicBp?: number;
  fastingBloodSugar?: number;
}

export interface FactorContribution {
  factor: string;
  detail: string;
  deltaYears: number;
  impact: 'protective' | 'neutral' | 'aging';
  explanation: string;
}

export interface WellnessAgeResult {
  actualAge: number;
  wellnessAge: number;
  yearsDelta: number;
  bmi: number;
  bmiCategory: string;
  healthScore: number;
  factors: FactorContribution[];
  summary: string;
  disclaimer: string;
}
