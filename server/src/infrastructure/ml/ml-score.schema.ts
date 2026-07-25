import { z } from 'zod';
import type { BiologicalAgeScore, FactorContribution } from '../../domain/biological-age/types';

/**
 * Wire contract for the ML inference service's biological-age scorer.
 *
 * Request:  POST {ML_SERVICE_URL}/biological-age/score
 *           headers: { X-API-Key }
 *           body:    { inputs: BiologicalAgeInput[] }
 * Response: 200 { scores: BiologicalAgeScore[] }  (one score per input, in order)
 *
 * Every response is validated against these schemas before it is trusted. Any
 * shape mismatch is treated as an ML failure and triggers the rule-based
 * fallback — a malformed model response must never reach the projection engine.
 */

const factorSchema = z.object({
  key: z.string(),
  label: z.string(),
  detail: z.string(),
  deltaYears: z.number().finite(),
  impact: z.enum(['protective', 'neutral', 'aging']),
  explanation: z.string(),
});

const scoreSchema = z.object({
  actualAge: z.number().finite(),
  biologicalAge: z.number().finite(),
  yearsDelta: z.number().finite(),
  bmi: z.number().finite(),
  bmiCategory: z.string(),
  healthScore: z.number().finite(),
  netDeltaYears: z.number().finite(),
  factors: z.array(factorSchema),
});

const scoreResponseSchema = z.object({
  scores: z.array(scoreSchema),
});

// Compile-time guarantees that the validated payloads match the domain types, so
// a drift in the domain shape is caught here at build time.
const _factorCheck: z.infer<typeof factorSchema> extends FactorContribution ? true : never = true;
const _scoreCheck: z.infer<typeof scoreSchema> extends BiologicalAgeScore ? true : never = true;
void _factorCheck;
void _scoreCheck;

/** Thrown when the ML service returns a body that is not a valid score batch. */
export class InvalidMlResponseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidMlResponseError';
  }
}

/**
 * Validate a raw ML response body and return the scores, or throw
 * {@link InvalidMlResponseError} if the shape is wrong or the count does not
 * match the number of inputs sent.
 */
export function parseMlScores(data: unknown, expectedCount: number): BiologicalAgeScore[] {
  const parsed = scoreResponseSchema.safeParse(data);
  if (!parsed.success) {
    throw new InvalidMlResponseError(
      `malformed score response: ${parsed.error.issues.map((i) => i.path.join('.') || '(root)').join(', ')}`,
    );
  }
  if (parsed.data.scores.length !== expectedCount) {
    throw new InvalidMlResponseError(
      `score count mismatch: expected ${expectedCount}, got ${parsed.data.scores.length}`,
    );
  }
  return parsed.data.scores;
}
