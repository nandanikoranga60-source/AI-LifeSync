/**
 * Verification for the Wellness Age module (Module 3).
 *
 * Checks the domain model directly (deterministic, edge cases) and drives the
 * real HTTP endpoint. No database required — the estimate is a stateless calculator.
 *
 * Run: npm run verify:wellness  (from server/)
 */
import { createServer, type Server } from 'node:http';

const HTTP_PORT = 4102;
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

async function main(): Promise<void> {
  const { estimateWellnessAge } = await import('../src/domain/wellness/WellnessAge');

  console.log('Domain model');
  const healthy = estimateWellnessAge({
    actualAge: 30,
    heightCm: 175,
    weightKg: 68,
    sleepHours: 8,
    activityLevel: 'active',
    waterLiters: 2.5,
    dietQuality: 'excellent',
    stressLevel: 2,
    smoking: 'none',
    alcohol: 'none',
  });
  check('healthy profile → wellness age younger than actual', healthy.wellnessAge < healthy.actualAge, `got ${healthy.wellnessAge}`);
  check('healthy profile → high health score (>75)', healthy.healthScore > 75, `got ${healthy.healthScore}`);

  const unhealthy = estimateWellnessAge({
    actualAge: 30,
    heightCm: 170,
    weightKg: 105, // BMI ~36
    sleepHours: 4.5,
    activityLevel: 'sedentary',
    waterLiters: 0.8,
    dietQuality: 'poor',
    stressLevel: 9,
    smoking: 'heavy',
    alcohol: 'heavy',
    systolicBp: 150,
    diastolicBp: 95,
    fastingBloodSugar: 140,
  });
  check('unhealthy profile → wellness age older than actual', unhealthy.wellnessAge > unhealthy.actualAge, `got ${unhealthy.wellnessAge}`);
  check('unhealthy profile → low health score (<40)', unhealthy.healthScore < 40, `got ${unhealthy.healthScore}`);
  check('unhealthy profile includes blood pressure + sugar factors', unhealthy.factors.some((f) => f.factor === 'Blood pressure') && unhealthy.factors.some((f) => f.factor === 'Blood sugar'));
  check('optional biomarkers omitted when not provided', !healthy.factors.some((f) => f.factor === 'Blood pressure'));
  check('deterministic (same input → same output)', JSON.stringify(estimateWellnessAge({ actualAge: 40, heightCm: 180, weightKg: 80, sleepHours: 7, activityLevel: 'moderate', waterLiters: 2, dietQuality: 'good', stressLevel: 4, smoking: 'none', alcohol: 'moderate' })) === JSON.stringify(estimateWellnessAge({ actualAge: 40, heightCm: 180, weightKg: 80, sleepHours: 7, activityLevel: 'moderate', waterLiters: 2, dietQuality: 'good', stressLevel: 4, smoking: 'none', alcohol: 'moderate' })));
  check('wellness age is clamped within a sane band', unhealthy.wellnessAge <= unhealthy.actualAge + 30 && healthy.wellnessAge >= 18);
  check('every factor has an explanation', healthy.factors.every((f) => f.explanation.length > 0));

  // HTTP endpoint
  const { createApp } = await import('../src/app');
  const app = createApp();
  const server: Server = createServer(app);
  await new Promise<void>((resolve) => server.listen(HTTP_PORT, resolve));
  console.log(`\nHTTP endpoint (${BASE}/wellness-age/estimate)`);

  try {
    const okRes = await post('/wellness-age/estimate', {
      actualAge: 45,
      heightCm: 172,
      weightKg: 82,
      sleepHours: 6,
      activityLevel: 'light',
      waterLiters: 1.5,
      dietQuality: 'average',
      stressLevel: 6,
      smoking: 'former',
      alcohol: 'moderate',
    });
    check('POST estimate → 200', okRes.status === 200, `got ${okRes.status}`);
    check('response has wellnessAge + healthScore + factors', typeof okRes.body?.data?.wellnessAge === 'number' && typeof okRes.body?.data?.healthScore === 'number' && Array.isArray(okRes.body?.data?.factors));

    // Coercion: numeric strings accepted.
    const coerced = await post('/wellness-age/estimate', {
      actualAge: '28', heightCm: '165', weightKg: '60', sleepHours: '7.5',
      activityLevel: 'moderate', waterLiters: '2', dietQuality: 'good',
      stressLevel: '3', smoking: 'none', alcohol: 'none',
    });
    check('POST estimate with numeric strings → 200 (coerced)', coerced.status === 200, `got ${coerced.status}`);

    const badAge = await post('/wellness-age/estimate', {
      actualAge: 10, heightCm: 170, weightKg: 70, sleepHours: 7,
      activityLevel: 'moderate', waterLiters: 2, dietQuality: 'good',
      stressLevel: 4, smoking: 'none', alcohol: 'none',
    });
    check('invalid age (10) → 422', badAge.status === 422, `got ${badAge.status}`);

    const badEnum = await post('/wellness-age/estimate', {
      actualAge: 30, heightCm: 170, weightKg: 70, sleepHours: 7,
      activityLevel: 'super-active', waterLiters: 2, dietQuality: 'good',
      stressLevel: 4, smoking: 'none', alcohol: 'none',
    });
    check('invalid enum → 422', badEnum.status === 422, `got ${badEnum.status}`);
  } finally {
    server.close();
    const { prisma } = await import('../src/infrastructure/database/prisma');
    await prisma.$disconnect().catch(() => undefined);
  }

  console.log(`\n──────────────────────────────────────────`);
  console.log(`  ${passed} passed, ${failed} failed`);
  if (failed > 0) {
    for (const f of failures) console.log(`   - ${f}`);
    process.exitCode = 1;
  } else {
    console.log('  ✅ Wellness Age module verified.');
  }
}

main().catch((error) => {
  console.error('Verification harness crashed:', error);
  process.exit(1);
});
