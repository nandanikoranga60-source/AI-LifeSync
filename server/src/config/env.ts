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
  ML_API_KEY: z.string().default(''),
  /** Per-attempt timeout for ML requests (ms). */
  ML_TIMEOUT_MS: z.coerce.number().int().positive().default(2000),
  /** Retries after the first attempt on timeout/network/5xx errors. */
  ML_RETRIES: z.coerce.number().int().min(0).max(5).default(1),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
    .join('\n');
  console.error(`\n✗ Invalid environment configuration:\n${issues}\n`);
  process.exit(1);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === 'production';
export const isTest = env.NODE_ENV === 'test';
