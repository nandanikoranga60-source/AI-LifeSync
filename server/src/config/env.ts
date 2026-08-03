import 'dotenv/config';
import { z } from 'zod';

/**
 * Validates and exposes environment configuration. The process fails fast on an
 * invalid environment so misconfiguration never reaches runtime.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CLIENT_ORIGIN: z.string().url().default('http://localhost:5173'),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  DIRECT_URL: z.string().optional(),

  JWT_ACCESS_SECRET: z.string().min(16).default('dev-access-secret-change-me-please'),
  JWT_REFRESH_SECRET: z.string().min(16).default('dev-refresh-secret-change-me-please'),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL: z.string().default('7d'),

  // Refresh-cookie SameSite policy. Use 'lax' for same-origin (local dev, single
  // domain). Set to 'none' when the frontend and API live on different domains
  // (e.g. two Vercel projects) so the browser sends the cookie on cross-site
  // requests; 'none' implies the cookie is also marked Secure.
  COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),

  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),

  // ── ML inference service (Python FastAPI in ml/) ────────────────────────
  // When ML_ENABLED is true, biological-age scoring is served by the ML model
  // (with an automatic rule-based fallback on any failure). When false, the
  // rule-based engine is used directly. Accepts true/1/yes/on (case-insensitive).
  ML_ENABLED: z
    .string()
    .default('false')
    .transform((v) => ['true', '1', 'yes', 'on'].includes(v.trim().toLowerCase())),
  ML_SERVICE_URL: z.string().url().default('http://127.0.0.1:8000'),
  // Shared secret for the ML service's X-API-Key header. Deliberately has NO
  // default: an empty key is not a working configuration, it is a 401 waiting to
  // happen at the first request. Required whenever a feature that calls the ML
  // service is enabled — enforced by the cross-field check below.
  ML_API_KEY: z.string().optional(),
  /** Per-attempt timeout for ML requests (ms). */
  ML_TIMEOUT_MS: z.coerce.number().int().positive().default(2000),
  /** Retries after the first attempt on timeout/network/5xx errors. */
  ML_RETRIES: z.coerce.number().int().min(0).max(5).default(1),

  // ── Lab-Based Biological Age (separate feature) ─────────────────────────
  // A DIFFERENT feature from the lifestyle projection above: it calls the
  // Random-Forest model at POST /biological-age and is NOT governed by
  // ML_ENABLED, which only gates the lifestyle scorer seam. It reuses the
  // service URL/key but takes its own timeout, because a single scoring call
  // against the forest is slower than the lifestyle seam's 2s budget allows.
  LAB_BIO_AGE_ENABLED: z
    .string()
    .default('true')
    .transform((v) => ['true', '1', 'yes', 'on'].includes(v.trim().toLowerCase())),
  LAB_BIO_AGE_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
});

/** Env names that were renamed. Set one of these and you get a targeted error. */
const RENAMED_VARS: ReadonlyArray<{ old: string; current: string }> = [
  { old: 'ML_SERVICE_API_KEY', current: 'ML_API_KEY' },
];

/**
 * Cross-field validation the per-field schema cannot express.
 *
 * Only genuinely fatal problems belong here — anything that makes the process
 * unable to serve ANY request. A renamed variable qualifies: it parses cleanly
 * while being silently ignored, so the operator believes a setting is applied
 * when it is not.
 */
const schema = envSchema.superRefine((_cfg, ctx) => {
  for (const { old, current } of RENAMED_VARS) {
    if (process.env[old] !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [old],
        message:
          `${old} was renamed to ${current} and is no longer read. ` +
          `Rename it in your environment (CI, staging, prod) and remove ${old}.`,
      });
    }
  }
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
    .join('\n');
  // Throw rather than process.exit(1). On a serverless platform the module is
  // evaluated inside the request handler's process: exiting there produces an
  // opaque FUNCTION_INVOCATION_FAILED with nothing in the logs explaining why,
  // whereas a thrown Error is captured and printed with this message intact.
  throw new Error(`Invalid environment configuration:\n${issues}`);
}

const raw = parsed.data;

/**
 * A missing ML_API_KEY disables the features that need it instead of killing
 * the process.
 *
 * This used to be a hard boot failure. That is the right severity for a
 * single-purpose service, but this process also serves auth, wellness, and the
 * rule-based lifestyle projection — none of which touch the ML service. Failing
 * boot meant one absent key for one optional feature took down sign-in too, and
 * on Vercel it did so as a blank 500 across every route at once.
 *
 * Degrading is only acceptable because it is loud: the reason is logged at
 * startup, and GET /api/health/ml reports the feature as disabled rather than
 * claiming health. The failure stays visible; it just stops being total.
 */
const mlApiKey = raw.ML_API_KEY?.trim();
const requestedMlConsumers = [
  raw.ML_ENABLED && 'ML_ENABLED',
  raw.LAB_BIO_AGE_ENABLED && 'LAB_BIO_AGE_ENABLED',
].filter(Boolean) as string[];

if (requestedMlConsumers.length > 0 && !mlApiKey) {
  console.error(
    `\n✗ ML_API_KEY is missing or empty, so ${requestedMlConsumers.join(' and ')} ` +
      `${requestedMlConsumers.length > 1 ? 'have' : 'has'} been disabled.\n` +
      `  Lab-Based Biological Age (/lab-biological-age) will not be served.\n` +
      `  Set ML_API_KEY to the same value as ML_API_KEY in the ML service's environment.\n` +
      `  The rest of the API (auth, wellness, lifestyle projection) is unaffected.\n`,
  );
}

export const env = {
  ...raw,
  // Narrowed to what is actually operable, so every downstream consumer reads
  // one consistent answer and requireMlApiKey() below can never be reached
  // without a key.
  ML_ENABLED: raw.ML_ENABLED && !!mlApiKey,
  LAB_BIO_AGE_ENABLED: raw.LAB_BIO_AGE_ENABLED && !!mlApiKey,
};

/**
 * The ML service API key, narrowed to a guaranteed non-empty string.
 *
 * Boot validation already rejects a missing key whenever an ML-consuming feature
 * is enabled, so reaching the throw here means a caller built an ML client on a
 * path where no such feature is on — a programming error, not a config one. This
 * keeps the invariant enforced instead of degrading to '' and shipping a request
 * that can only come back 401.
 */
export function requireMlApiKey(): string {
  const key = env.ML_API_KEY?.trim();
  if (!key) {
    throw new Error(
      'ML_API_KEY is unset but an ML service client was constructed. ' +
        'Enable ML_ENABLED / LAB_BIO_AGE_ENABLED only with a key configured.',
    );
  }
  return key;
}

export const isProduction = env.NODE_ENV === 'production';
export const isTest = env.NODE_ENV === 'test';
