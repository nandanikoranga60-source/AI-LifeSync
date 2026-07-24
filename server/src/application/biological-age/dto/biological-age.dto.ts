import { z } from 'zod';
import type { BiologicalAgeInput } from '../../../domain/biological-age/types';

/**
 * Request schema for POST /api/biological-age/project.
 *
 * Coerces numeric strings (forms submit strings) and validates every field.
 * The inferred output type is assignable to the domain's {@link BiologicalAgeInput},
 * so the use case receives a clean, typed, coerced object.
 *
 * Non-modifiable medical context has sensible defaults so a partial medical
 * section is accepted, while personal + lifestyle fields are required — omitting
 * one yields a 422.
 */
export const biologicalAgeSchema = z.object({
  // Personal
  actualAge: z.coerce.number().int().min(18, 'Age must be 18+').max(100),
  gender: z.enum(['male', 'female', 'other']),
  heightCm: z.coerce.number().min(120, 'Height seems too low').max(230),
  weightKg: z.coerce.number().min(30, 'Weight seems too low').max(300),

  // Lifestyle
  exerciseMinutes: z.coerce.number().min(0).max(600),
  stepsPerDay: z.coerce.number().int().min(0).max(60000),
  sleepHours: z.coerce.number().min(0).max(14),
  sleepQuality: z.enum(['poor', 'fair', 'good', 'excellent']),
  waterLiters: z.coerce.number().min(0).max(8),
  smoking: z.enum(['none', 'former', 'light', 'heavy']),
  alcohol: z.enum(['none', 'moderate', 'heavy']),
  dietQuality: z.enum(['poor', 'average', 'good', 'excellent']),
  stressLevel: z.coerce.number().int().min(1).max(10),
  screenTimeHours: z.coerce.number().min(0).max(24),
  sittingHours: z.coerce.number().min(0).max(24),
  occupation: z.enum(['desk', 'mixed', 'active', 'manual']),
  activityLevel: z.enum(['sedentary', 'light', 'moderate', 'active', 'athlete']),

  // Medical
  systolicBp: z.coerce.number().min(70).max(250).optional(),
  diastolicBp: z.coerce.number().min(40).max(150).optional(),
  diabetes: z.enum(['none', 'prediabetes', 'type1', 'type2']).default('none'),
  heartDisease: z.boolean().default(false),
  cholesterol: z.enum(['normal', 'borderline', 'high', 'unknown']).default('unknown'),
  fastingBloodSugar: z.coerce.number().min(50).max(400).optional(),
  familyHistory: z
    .object({
      heartDisease: z.boolean().default(false),
      diabetes: z.boolean().default(false),
      hypertension: z.boolean().default(false),
    })
    .default({ heartDisease: false, diabetes: false, hypertension: false }),
});

// Compile-time guarantee that the validated payload satisfies the domain input.
export type BiologicalAgeRequest = z.infer<typeof biologicalAgeSchema>;
const _typeCheck: BiologicalAgeRequest extends BiologicalAgeInput ? true : never = true;
void _typeCheck;
