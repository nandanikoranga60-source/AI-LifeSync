/**
 * Lab-Based Biological Age — client types.
 *
 * A separate feature from the lifestyle projection in `features/biological-age`.
 * This one is scored by the NHANES Random-Forest model from clinical lab values;
 * the two never share state, inputs, or results.
 */

export type Sex = 'male' | 'female';
export type AgeBand = 'younger' | 'on_track' | 'older';

/** Only age and sex are required — every biomarker is optional. */
export interface LabBiologicalAgeInput {
  age: number;
  sex: Sex;
  incomePovertyRatio?: number;
  bmi?: number;
  waistCm?: number;
  systolicBp?: number;
  pulseBpm?: number;
  albuminGDl?: number;
  creatinineMgDl?: number;
  glucoseMgDl?: number;
  alkalinePhosphataseUL?: number;
  lymphocytePct?: number;
  mcvFl?: number;
  rdwPct?: number;
  wbc1000UL?: number;
  hba1cPct?: number;
  totalCholesterolMgDl?: number;
  hdlMgDl?: number;
  uricAcidMgDl?: number;
  hemoglobinGDl?: number;
  egfr?: number;
}

export interface LabBiologicalAgeResult {
  biologicalAge: number;
  chronologicalAge: number;
  ageDelta: number;
  /** Probability in [0,1] of all-cause death within `horizonMonths`. */
  mortalityRisk: number;
  horizonMonths: number;
  cohortRiskAtAge: number;
  band: AgeBand;
  /** Readable labels of biomarkers filled with the population median. */
  imputedFeatures: string[];
  modelTrainedAt: string;
}

/** A biomarker input rendered on the form. */
export interface LabField {
  key: keyof LabBiologicalAgeInput;
  label: string;
  unit?: string;
  min: number;
  max: number;
  step: number;
  placeholder?: string;
}

export interface LabFieldGroup {
  title: string;
  description: string;
  fields: LabField[];
}

/**
 * Grouped for the form. Ranges mirror the server DTO and the model's own bounds,
 * so a value rejected here would have been rejected there too.
 */
export const LAB_FIELD_GROUPS: LabFieldGroup[] = [
  {
    title: 'Body & vitals',
    description: 'From a routine check-up. Leave blank if you don’t have the number.',
    fields: [
      { key: 'bmi', label: 'Body mass index', unit: 'BMI', min: 10, max: 70, step: 0.1, placeholder: '24.5' },
      { key: 'waistCm', label: 'Waist circumference', unit: 'cm', min: 50, max: 200, step: 0.5, placeholder: '88' },
      { key: 'systolicBp', label: 'Systolic blood pressure', unit: 'mmHg', min: 70, max: 250, step: 1, placeholder: '120' },
      { key: 'pulseBpm', label: 'Resting pulse', unit: 'bpm', min: 30, max: 200, step: 1, placeholder: '68' },
    ],
  },
  {
    title: 'Blood chemistry',
    description: 'Standard comprehensive metabolic panel values.',
    fields: [
      { key: 'albuminGDl', label: 'Serum albumin', unit: 'g/dL', min: 1, max: 6, step: 0.1, placeholder: '4.3' },
      { key: 'creatinineMgDl', label: 'Serum creatinine', unit: 'mg/dL', min: 0.1, max: 20, step: 0.01, placeholder: '0.9' },
      { key: 'glucoseMgDl', label: 'Serum glucose', unit: 'mg/dL', min: 30, max: 600, step: 1, placeholder: '95' },
      { key: 'alkalinePhosphataseUL', label: 'Alkaline phosphatase', unit: 'U/L', min: 5, max: 1000, step: 1, placeholder: '70' },
      { key: 'uricAcidMgDl', label: 'Uric acid', unit: 'mg/dL', min: 0.5, max: 20, step: 0.1, placeholder: '5.2' },
      { key: 'egfr', label: 'Estimated GFR', unit: 'mL/min', min: 1, max: 200, step: 1, placeholder: '95' },
    ],
  },
  {
    title: 'Complete blood count',
    description: 'From a standard CBC with differential.',
    fields: [
      { key: 'hemoglobinGDl', label: 'Hemoglobin', unit: 'g/dL', min: 3, max: 25, step: 0.1, placeholder: '14.2' },
      { key: 'lymphocytePct', label: 'Lymphocyte percent', unit: '%', min: 0, max: 100, step: 0.1, placeholder: '30' },
      { key: 'mcvFl', label: 'Mean corpuscular volume', unit: 'fL', min: 50, max: 130, step: 0.1, placeholder: '90' },
      { key: 'rdwPct', label: 'Red cell distribution width', unit: '%', min: 8, max: 30, step: 0.1, placeholder: '13.0' },
      { key: 'wbc1000UL', label: 'White blood cell count', unit: '×10³/µL', min: 0.5, max: 100, step: 0.1, placeholder: '6.5' },
    ],
  },
  {
    title: 'Lipids & glycemic',
    description: 'From a lipid panel and HbA1c test.',
    fields: [
      { key: 'hba1cPct', label: 'Glycohemoglobin (HbA1c)', unit: '%', min: 3, max: 20, step: 0.1, placeholder: '5.4' },
      { key: 'totalCholesterolMgDl', label: 'Total cholesterol', unit: 'mg/dL', min: 50, max: 500, step: 1, placeholder: '185' },
      { key: 'hdlMgDl', label: 'HDL cholesterol', unit: 'mg/dL', min: 5, max: 200, step: 1, placeholder: '55' },
    ],
  },
];

export const LAB_FIELDS: LabField[] = LAB_FIELD_GROUPS.flatMap((g) => g.fields);
