import { z } from 'zod';

// Optional numeric fields come from text inputs: '' → undefined, else a number.
const optionalNumber = (min: number, max: number) =>
  z
    .union([z.literal(''), z.coerce.number().min(min).max(max)])
    .transform((v) => (v === '' ? undefined : v))
    .optional();

export const wellnessFormSchema = z.object({
  actualAge: z.coerce.number({ message: 'Required' }).int().min(18, '18 or older').max(100),
  heightCm: z.coerce.number({ message: 'Required' }).min(120, 'Too low').max(230),
  weightKg: z.coerce.number({ message: 'Required' }).min(30, 'Too low').max(300),
  sleepHours: z.coerce.number({ message: 'Required' }).min(0).max(14),
  activityLevel: z.enum(['sedentary', 'light', 'moderate', 'active', 'athlete']),
  waterLiters: z.coerce.number({ message: 'Required' }).min(0).max(8),
  dietQuality: z.enum(['poor', 'average', 'good', 'excellent']),
  stressLevel: z.coerce.number().int().min(1).max(10),
  smoking: z.enum(['none', 'former', 'light', 'heavy']),
  alcohol: z.enum(['none', 'moderate', 'heavy']),
  systolicBp: optionalNumber(70, 250),
  diastolicBp: optionalNumber(40, 150),
  fastingBloodSugar: optionalNumber(50, 400),
});

export type WellnessFormValues = z.infer<typeof wellnessFormSchema>;
