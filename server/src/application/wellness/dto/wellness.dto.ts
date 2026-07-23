import { z } from 'zod';

/** Request schema for the wellness-age estimate. Coerces numeric strings. */
export const wellnessAgeSchema = z.object({
  actualAge: z.coerce.number().int().min(18, 'Age must be 18+').max(100),
  heightCm: z.coerce.number().min(120, 'Height seems too low').max(230),
  weightKg: z.coerce.number().min(30, 'Weight seems too low').max(300),
  sleepHours: z.coerce.number().min(0).max(14),
  activityLevel: z.enum(['sedentary', 'light', 'moderate', 'active', 'athlete']),
  waterLiters: z.coerce.number().min(0).max(8),
  dietQuality: z.enum(['poor', 'average', 'good', 'excellent']),
  stressLevel: z.coerce.number().int().min(1).max(10),
  smoking: z.enum(['none', 'former', 'light', 'heavy']),
  alcohol: z.enum(['none', 'moderate', 'heavy']),
  systolicBp: z.coerce.number().min(70).max(250).optional(),
  diastolicBp: z.coerce.number().min(40).max(150).optional(),
  fastingBloodSugar: z.coerce.number().min(50).max(400).optional(),
});

export type WellnessAgeRequest = z.infer<typeof wellnessAgeSchema>;
