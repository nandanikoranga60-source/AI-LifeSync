/**
 * Verification for the Biological Age Projection module (Steps 1–2).
 *
 *  - Step 1: pure domain engine — scorer, projection engine, recommendations, insights.
 *  - Step 2: DTO validation, response mapper (unit) and the real HTTP endpoint
 *    POST /api/biological-age/project (integration): valid, invalid, boundary,
 *    missing-field and coercion cases.
 *
 * No database is required — the projection is a stateless calculator.
 *
 * Run: npm run verify:bioage   (from server/)
 */
import { createServer, type Server } from 'node:http';
import {
  projectBiologicalAge,
  type BiologicalAgeInput,
} from '../src/domain/biological-age';

const HTTP_PORT = 4103;
const BASE = `http://127.0.0.1:${HTTP_PORT}/api`;

process.env.NODE_ENV = 'development';
process.env.PORT = String(HTTP_PORT);
process.env.DATABASE_URL = 'postgresql://unused:unused@127.0.0.1:1/none?sslmode=disable';

let passed = 0;
let failed = 0;
const failures: string[] = [];

function check(label: string, condition: boolean, detail?: string): void {
  if (condition) {
    passed += 1;
    console.log(`  ✓ ${label}`);
  } else {
    failed += 1;
    failures.push(label + (detail ? ` — ${detail}` : ''));
    console.log(`  ✗ ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

async function post(path: string, body: unknown): Promise<{ status: number; body: any }> {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

const healthy: BiologicalAgeInput = {
  actualAge: 30,
  gender: 'male',
  heightCm: 178,
  weightKg: 72,
  exerciseMinutes: 45,
  stepsPerDay: 11000,
  sleepHours: 8,
  sleepQuality: 'excellent',
  waterLiters: 2.6,
  smoking: 'none',
  alcohol: 'none',
  dietQuality: 'excellent',
  stressLevel: 2,
  screenTimeHours: 2,
  sittingHours: 5,
  occupation: 'active',
  activityLevel: 'active',
  diabetes: 'none',
  heartDisease: false,
  cholesterol: 'normal',
  familyHistory: { heartDisease: false, diabetes: false, hypertension: false },
};

const unhealthy: BiologicalAgeInput = {
  actualAge: 30,
  gender: 'male',
  heightCm: 170,
  weightKg: 105, // BMI ~36
  exerciseMinutes: 0,
  stepsPerDay: 2500,
  sleepHours: 4.5,
  sleepQuality: 'poor',
  waterLiters: 0.8,
  smoking: 'heavy',
  alcohol: 'heavy',
  dietQuality: 'poor',
  stressLevel: 9,
  screenTimeHours: 8,
  sittingHours: 12,
  occupation: 'desk',
  activityLevel: 'sedentary',
  systolicBp: 150,
  diastolicBp: 95,
  fastingBloodSugar: 140,
  diabetes: 'none',
  heartDisease: false,
  cholesterol: 'high',
  familyHistory: { heartDisease: true, diabetes: true, hypertension: false },
};

// A realistic mid-range payload for the HTTP layer.
const validPayload = {
  actualAge: 42,
  gender: 'female',
  heightCm: 165,
  weightKg: 74,
  exerciseMinutes: 20,
  stepsPerDay: 6000,
  sleepHours: 6.5,
  sleepQuality: 'fair',
  waterLiters: 1.6,
  smoking: 'former',
  alcohol: 'moderate',
  dietQuality: 'average',
  stressLevel: 6,
  screenTimeHours: 5,
  sittingHours: 9,
  occupation: 'desk',
  activityLevel: 'light',
  systolicBp: 128,
  diastolicBp: 82,
  diabetes: 'none',
  heartDisease: false,
  cholesterol: 'borderline',
  familyHistory: { heartDisease: true, diabetes: false, hypertension: false },
};

const get = (points: { yearOffset: number; biologicalAge: number }[], t: number): number =>
  points.find((p) => p.yearOffset === t)!.biologicalAge;

async function main(): Promise<void> {
  // ── Step 1: domain engine ──────────────────────────────────────────────
  console.log('Domain · scorer');
  const h = await projectBiologicalAge(healthy);
  const u = await projectBiologicalAge(unhealthy);
  check('healthy profile → biological age younger than actual', h.score.biologicalAge < h.score.actualAge, `got ${h.score.biologicalAge}`);
  check('healthy profile → high health score (>75)', h.score.healthScore > 75, `got ${h.score.healthScore}`);
  check('unhealthy profile → biological age older than actual', u.score.biologicalAge > u.score.actualAge, `got ${u.score.biologicalAge}`);
  check('unhealthy profile → low health score (<40)', u.score.healthScore < 40, `got ${u.score.healthScore}`);
  check('every factor has a non-empty explanation', h.score.factors.every((f) => f.explanation.length > 0));
  check('optional biomarkers omitted when not provided', !h.score.factors.some((f) => f.key === 'bloodPressure'));
  check('unhealthy includes BP + cholesterol + family-history factors',
    ['bloodPressure', 'cholesterol', 'familyHistory'].every((k) => u.score.factors.some((f) => f.key === k)));

  console.log('\nDomain · projection engine');
  const scenarios = u.scenarios;
  check('three scenarios returned', scenarios.length === 3);
  check('horizons are 0/5/10/20 for every scenario',
    scenarios.every((s) => s.points.map((p) => p.yearOffset).join(',') === '0,5,10,20'));
  check('all scenarios share the same starting biological age (t=0)',
    new Set(scenarios.map((s) => get(s.points, 0))).size === 1);
  const cur = scenarios.find((s) => s.key === 'current')!;
  const imp = scenarios.find((s) => s.key === 'improved')!;
  const opt = scenarios.find((s) => s.key === 'optimized')!;
  check('current lifestyle ages faster than improved at +20', get(cur.points, 20) > get(imp.points, 20));
  check('optimized is the youngest trajectory at +20', get(opt.points, 20) < get(imp.points, 20));
  check('reversal effect: optimized at +5 is younger than the starting age', get(opt.points, 5) < get(opt.points, 0));
  check('current lifestyle biological age climbs over time', get(cur.points, 20) > get(cur.points, 0));

  console.log('\nDomain · recommendations + insights');
  check('unhealthy profile yields recommendations', u.recommendations.length > 0, `got ${u.recommendations.length}`);
  check('recommendations sorted by biggest improvement first',
    u.recommendations.every((r, i) => i === 0 || u.recommendations[i - 1]!.estimatedImpactYears <= r.estimatedImpactYears));
  check('every recommendation has a negative (improving) impact', u.recommendations.every((r) => r.estimatedImpactYears < 0));
  check('already-healthy profile has few/no recommendations', h.recommendations.length <= 2, `got ${h.recommendations.length}`);
  check('insights are generated', u.insights.length >= 3, `got ${u.insights.length}`);
  check('deterministic (same input → same output)',
    JSON.stringify(await projectBiologicalAge(unhealthy)) === JSON.stringify(await projectBiologicalAge(unhealthy)));

  // ── Step 2: DTO validation (unit) ──────────────────────────────────────
  console.log('\nDTO · validation');
  const { biologicalAgeSchema } = await import('../src/application/biological-age/dto/biological-age.dto');
  check('valid payload parses', biologicalAgeSchema.safeParse(validPayload).success);
  check('medical defaults applied when omitted', (() => {
    const { systolicBp, diastolicBp, diabetes, heartDisease, cholesterol, familyHistory, ...minimal } = validPayload;
    const parsed = biologicalAgeSchema.safeParse(minimal);
    return parsed.success && parsed.data.diabetes === 'none' && parsed.data.cholesterol === 'unknown' &&
      parsed.data.heartDisease === false && parsed.data.familyHistory.diabetes === false;
  })());
  check('missing required field (heightCm) → fails', !biologicalAgeSchema.safeParse({ ...validPayload, heightCm: undefined }).success);
  check('invalid enum (sleepQuality) → fails', !biologicalAgeSchema.safeParse({ ...validPayload, sleepQuality: 'amazing' }).success);
  check('boundary: actualAge 18 ok, 17 fails',
    biologicalAgeSchema.safeParse({ ...validPayload, actualAge: 18 }).success &&
    !biologicalAgeSchema.safeParse({ ...validPayload, actualAge: 17 }).success);
  check('boundary: stressLevel 10 ok, 11 fails',
    biologicalAgeSchema.safeParse({ ...validPayload, stressLevel: 10 }).success &&
    !biologicalAgeSchema.safeParse({ ...validPayload, stressLevel: 11 }).success);
  check('numeric strings are coerced', (() => {
    const parsed = biologicalAgeSchema.safeParse({ ...validPayload, actualAge: '42', heightCm: '165', stepsPerDay: '6000' });
    return parsed.success && parsed.data.actualAge === 42 && parsed.data.stepsPerDay === 6000;
  })());

  // ── Step 2: response mapper (unit) ─────────────────────────────────────
  console.log('\nMapper · response shape');
  const { toBiologicalAgeResponse } = await import('../src/application/biological-age/mappers/biological-age.mapper');
  const dto = toBiologicalAgeResponse(u);
  check('maps chronological + current biological age', dto.chronologicalAge === u.score.actualAge && dto.currentBiologicalAge === u.score.biologicalAge);
  check('difference = current − chronological', dto.difference === Math.round((u.score.biologicalAge - u.score.actualAge) * 10) / 10);
  check('scenarios expose fiveYears/tenYears/twentyYears',
    typeof dto.scenarios.currentLifestyle.fiveYears === 'number' &&
    typeof dto.scenarios.improvedLifestyle.tenYears === 'number' &&
    typeof dto.scenarios.optimizedLifestyle.twentyYears === 'number');
  check('scenario horizons match domain points',
    dto.scenarios.currentLifestyle.twentyYears === get(cur.points, 20) &&
    dto.scenarios.optimizedLifestyle.fiveYears === get(opt.points, 5));
  check('drivers carry direction consistent with impact sign',
    dto.drivers.every((d) => d.direction === (d.impact >= 0 ? 'increase' : 'decrease')));
  check('drivers exclude neutral factors', dto.drivers.length <= u.score.factors.length && dto.drivers.every((d) => Math.abs(d.impact) >= 0.25));
  check('recommendations expose title + estimatedGain', dto.recommendations.every((r) => typeof r.title === 'string' && typeof r.estimatedGain === 'number'));

  // ── Step 2: HTTP integration ───────────────────────────────────────────
  const { buildContainer } = await import('../src/container');
  const { createApp } = await import('../src/app');
  const app = createApp(buildContainer());
  const server: Server = createServer(app);
  await new Promise<void>((resolve) => server.listen(HTTP_PORT, resolve));
  console.log(`\nHTTP · POST ${BASE}/biological-age/project`);

  try {
    const okRes = await post('/biological-age/project', validPayload);
    check('valid request → 200', okRes.status === 200, `got ${okRes.status}`);
    const data = okRes.body?.data;
    check('response is wrapped in { data }', !!data);
    check('body has full contract shape', !!data &&
      typeof data.chronologicalAge === 'number' &&
      typeof data.currentBiologicalAge === 'number' &&
      typeof data.healthScore === 'number' &&
      typeof data.difference === 'number' &&
      !!data.scenarios?.currentLifestyle && !!data.scenarios?.improvedLifestyle && !!data.scenarios?.optimizedLifestyle &&
      Array.isArray(data.drivers) && Array.isArray(data.recommendations));
    check('scenario horizons present in HTTP body',
      !!data && typeof data.scenarios.currentLifestyle.fiveYears === 'number' &&
      typeof data.scenarios.optimizedLifestyle.twentyYears === 'number');

    const omitted = { ...validPayload };
    delete (omitted as Record<string, unknown>).diabetes;
    delete (omitted as Record<string, unknown>).familyHistory;
    const defaultsRes = await post('/biological-age/project', omitted);
    check('optional medical fields may be omitted → 200', defaultsRes.status === 200, `got ${defaultsRes.status}`);

    const coerced = await post('/biological-age/project', { ...validPayload, actualAge: '42', heightCm: '165', weightKg: '74' });
    check('numeric strings coerced over HTTP → 200', coerced.status === 200, `got ${coerced.status}`);

    const missing = { ...validPayload } as Record<string, unknown>;
    delete missing.heightCm;
    const missingRes = await post('/biological-age/project', missing);
    check('missing required field → 422', missingRes.status === 422, `got ${missingRes.status}`);

    const badEnum = await post('/biological-age/project', { ...validPayload, activityLevel: 'super-active' });
    check('invalid enum → 422', badEnum.status === 422, `got ${badEnum.status}`);

    const badBoundary = await post('/biological-age/project', { ...validPayload, actualAge: 12 });
    check('out-of-range age (12) → 422', badBoundary.status === 422, `got ${badBoundary.status}`);
  } finally {
    server.close();
    const { prisma } = await import('../src/infrastructure/database/prisma');
    await prisma.$disconnect().catch(() => undefined);
  }

  // ── Human-readable sample ──────────────────────────────────────────────
  console.log('\n── Sample projection (unhealthy 30-year-old) ─────────────');
  console.log(`  Biological age today: ${u.score.biologicalAge} (health score ${u.score.healthScore})`);
  console.log('  Horizon │ Current │ Improved │ Optimized');
  for (const t of [0, 5, 10, 20]) {
    console.log(
      `   +${String(t).padStart(2)}yr  │  ${String(get(cur.points, t)).padStart(5)}  │  ${String(get(imp.points, t)).padStart(6)}  │  ${String(get(opt.points, t)).padStart(6)}`,
    );
  }

  console.log(`\n──────────────────────────────────────────`);
  console.log(`  ${passed} passed, ${failed} failed`);
  if (failed > 0) {
    for (const f of failures) console.log(`   - ${f}`);
    process.exitCode = 1;
  } else {
    console.log('  ✅ Biological Age module verified (domain + API).');
  }
}

main().catch((error) => {
  console.error('Verification harness crashed:', error);
  process.exit(1);
});
