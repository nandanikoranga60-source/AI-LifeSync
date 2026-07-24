/** BMI helpers — shared by the live indicator and the engine. */

export function computeBmi(heightCm: number, weightKg: number): number {
  if (!heightCm || !weightKg) return 0;
  const m = heightCm / 100;
  return Math.round((weightKg / (m * m)) * 10) / 10;
}

export function bmiCategory(bmi: number): string {
  if (bmi <= 0) return '—';
  if (bmi < 18.5) return 'underweight';
  if (bmi < 25) return 'healthy';
  if (bmi < 30) return 'overweight';
  if (bmi < 35) return 'obese I';
  return 'obese II+';
}

/** Tone for the BMI badge, aligned with the design tokens. */
export function bmiTone(bmi: number): 'neutral' | 'success' | 'warning' | 'danger' {
  if (bmi <= 0) return 'neutral';
  if (bmi < 18.5) return 'warning';
  if (bmi < 25) return 'success';
  if (bmi < 30) return 'warning';
  return 'danger';
}
