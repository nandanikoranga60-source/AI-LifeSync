import { z } from 'zod';

/**
 * Lab-Based Biological Age — request/response contract.
 *
 * This is a SEPARATE feature from the lifestyle biological-age projection in
 * `application/biological-age/`. It is backed by the NHANES Random-Forest
 * mortality model served by the Python service, takes clinical lab values rather
 * than habits, and shares no code with the lifestyle engine.
 *
 * The API surface here is camelCase (matching the rest of this codebase); the
 * ML service speaks snake_case. {@link LAB_FIELDS} is the single source of truth
 * for that mapping, the validation ranges, and the display labels, so the three
 * can never drift apart.
 */

/** Ranges mirror the ML service's own pydantic bounds — reject early, same limits. */
export interface LabFieldSpec {
  /** camelCase key on this API. */
  key: string;
  /** snake_case field the ML service expects. */
  wire: string;
  /** NHANES variable code, as returned in the model's `imputed_features`. */
  nhanes: string;
  label: string;
  min: number;
  max: number;
}

export const LAB_FIELDS: readonly LabFieldSpec[] = [
  { key: 'incomePovertyRatio', wire: 'income_poverty_ratio', nhanes: 'INDFMPIR', label: 'Income-to-poverty ratio', min: 0, max: 5 },
  { key: 'bmi', wire: 'bmi', nhanes: 'BMXBMI', label: 'Body mass index', min: 10, max: 70 },
  { key: 'waistCm', wire: 'waist_cm', nhanes: 'BMXWAIST', label: 'Waist circumference', min: 50, max: 200 },
  { key: 'systolicBp', wire: 'systolic_bp', nhanes: 'VNAVEBPXSY', label: 'Systolic blood pressure', min: 70, max: 250 },
  { key: 'pulseBpm', wire: 'pulse_bpm', nhanes: 'BPXPLS', label: 'Resting pulse', min: 30, max: 200 },
  { key: 'albuminGDl', wire: 'albumin_g_dl', nhanes: 'LBXSAL', label: 'Serum albumin', min: 1, max: 6 },
  { key: 'creatinineMgDl', wire: 'creatinine_mg_dl', nhanes: 'LBXSCR', label: 'Serum creatinine', min: 0.1, max: 20 },
  { key: 'glucoseMgDl', wire: 'glucose_mg_dl', nhanes: 'LBXSGL', label: 'Serum glucose', min: 30, max: 600 },
  { key: 'alkalinePhosphataseUL', wire: 'alkaline_phosphatase_u_l', nhanes: 'LBXSAPSI', label: 'Alkaline phosphatase', min: 5, max: 1000 },
  { key: 'lymphocytePct', wire: 'lymphocyte_pct', nhanes: 'LBXLYPCT', label: 'Lymphocyte percent', min: 0, max: 100 },
  { key: 'mcvFl', wire: 'mcv_fl', nhanes: 'LBXMCVSI', label: 'Mean corpuscular volume', min: 50, max: 130 },
  { key: 'rdwPct', wire: 'rdw_pct', nhanes: 'LBXRDW', label: 'Red cell distribution width', min: 8, max: 30 },
  { key: 'wbc1000UL', wire: 'wbc_1000_ul', nhanes: 'LBXWBCSI', label: 'White blood cell count', min: 0.5, max: 100 },
  { key: 'hba1cPct', wire: 'hba1c_pct', nhanes: 'LBXGH', label: 'Glycohemoglobin (HbA1c)', min: 3, max: 20 },
  { key: 'totalCholesterolMgDl', wire: 'total_cholesterol_mg_dl', nhanes: 'LBXTC', label: 'Total cholesterol', min: 50, max: 500 },
  { key: 'hdlMgDl', wire: 'hdl_mg_dl', nhanes: 'LBDHDD', label: 'HDL cholesterol', min: 5, max: 200 },
  { key: 'uricAcidMgDl', wire: 'uric_acid_mg_dl', nhanes: 'LBXSUA', label: 'Uric acid', min: 0.5, max: 20 },
  { key: 'hemoglobinGDl', wire: 'hemoglobin_g_dl', nhanes: 'LBXHGB', label: 'Hemoglobin', min: 3, max: 25 },
  { key: 'egfr', wire: 'egfr', nhanes: 'VNEGFR', label: 'Estimated GFR', min: 1, max: 200 },
] as const;

/** NHANES code -> readable label, for translating the model's `imputed_features`. */
export const NHANES_LABELS: Readonly<Record<string, string>> = Object.freeze({
  RIDAGEYR: 'Age',
  RIAGENDR: 'Sex',
  ...Object.fromEntries(LAB_FIELDS.map((f) => [f.nhanes, f.label])),
});

const optionalBiomarkers = Object.fromEntries(
  LAB_FIELDS.map((f) => [f.key, z.coerce.number().min(f.min).max(f.max).optional()]),
) as Record<string, z.ZodOptional<z.ZodNumber>>;

/**
 * Only age and sex are required. Every biomarker is optional — the model imputes
 * anything omitted with the training median it was fitted with, and the response
 * reports exactly which values were filled in that way.
 *
 * The age bounds are the model's trained range, not a UI preference: outside
 * 20-84 the model has no support and the estimate would be extrapolation.
 */
export const labBiologicalAgeSchema = z
  .object({
    age: z.coerce.number().min(20).max(84),
    sex: z.enum(['male', 'female']),
    ...optionalBiomarkers,
  })
  .strict();

export type LabBiologicalAgeInput = z.infer<typeof labBiologicalAgeSchema>;

export interface LabBiologicalAgeResult {
  biologicalAge: number;
  chronologicalAge: number;
  ageDelta: number;
  /** Probability in [0,1] of all-cause death within `horizonMonths`. */
  mortalityRisk: number;
  horizonMonths: number;
  /** Average risk for the cohort at this chronological age, for comparison. */
  cohortRiskAtAge: number;
  band: 'younger' | 'on_track' | 'older';
  /** Readable labels of the biomarkers filled with the population median. */
  imputedFeatures: string[];
  modelTrainedAt: string;
}
