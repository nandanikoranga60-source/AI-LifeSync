import { z } from 'zod';
import type { BiologicalAgeInput } from '../types';

/**
 * Assessment form schema (client) — mirrors the backend DTO
 * (server/src/application/biological-age/dto/biological-age.dto.ts).
 *
 * The pure input components always emit concrete values (numbers — never strings;
 * selects/checkboxes are always set from DEFAULT_VALUES), so this schema needs
 * neither coercion nor `.default()`. That keeps z.input ≡ z.output, which is what
 * lets React Hook Form's resolver types line up cleanly. Coercion/defaults still
 * live on the server DTO, which is the authority for raw HTTP payloads.
 */

const num = (msg = 'Required') => z.number({ message: msg });

export const assessmentSchema = z.object({
  // Personal
  actualAge: num().int('Whole number').min(18, '18 or older').max(100, 'Too high'),
  gender: z.enum(['male', 'female', 'other'], { message: 'Required' }),
  heightCm: num().min(120, 'Too low').max(230, 'Too high'),
  weightKg: num().min(30, 'Too low').max(300, 'Too high'),

  // Lifestyle
  exerciseMinutes: num().min(0).max(600, 'Too high'),
  stepsPerDay: num().int().min(0).max(60000, 'Too high'),
  sleepHours: num().min(0).max(14, 'Too high'),
  sleepQuality: z.enum(['poor', 'fair', 'good', 'excellent'], { message: 'Required' }),
  waterLiters: num().min(0).max(8, 'Too high'),
  smoking: z.enum(['none', 'former', 'light', 'heavy'], { message: 'Required' }),
  alcohol: z.enum(['none', 'moderate', 'heavy'], { message: 'Required' }),
  dietQuality: z.enum(['poor', 'average', 'good', 'excellent'], { message: 'Required' }),
  stressLevel: num().int().min(1).max(10),
  screenTimeHours: num().min(0).max(24, 'Too high'),
  sittingHours: num().min(0).max(24, 'Too high'),
  occupation: z.enum(['desk', 'mixed', 'active', 'manual'], { message: 'Required' }),
  activityLevel: z.enum(['sedentary', 'light', 'moderate', 'active', 'athlete'], { message: 'Required' }),

  // Medical — optional biomarkers; enums/flags always present (from DEFAULT_VALUES).
  systolicBp: z.number().min(70, 'Too low').max(250, 'Too high').optional(),
  diastolicBp: z.number().min(40, 'Too low').max(150, 'Too high').optional(),
  diabetes: z.enum(['none', 'prediabetes', 'type1', 'type2']),
  heartDisease: z.boolean(),
  cholesterol: z.enum(['normal', 'borderline', 'high', 'unknown']),
  fastingBloodSugar: z.number().min(50, 'Too low').max(400, 'Too high').optional(),
  familyHistory: z.object({
    heartDisease: z.boolean(),
    diabetes: z.boolean(),
    hypertension: z.boolean(),
  }),
});

export type AssessmentFormValues = z.input<typeof assessmentSchema>;
export type AssessmentParsed = z.output<typeof assessmentSchema>;

// Compile-time guarantee the parsed form satisfies the API input contract.
const _typeCheck: AssessmentParsed extends BiologicalAgeInput ? true : never = true;
void _typeCheck;
