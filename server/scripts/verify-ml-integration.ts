/**
 * Verification for the ML integration layer (Node side).
 *
 * Proves the adapter architecture works WITHOUT any real model: a fake ML HTTP
 * server stands in for the Python service and is toggled through every failure
 * mode. Covers the task's required cases:
 *
 *   - ML enabled  → MlBiologicalAgeScorer serves the model's result
 *   - ML disabled → RuleBasedBiologicalAgeScorer serves directly
 *   - ML timeout  → request aborts, falls back to rule-based, never fails
 *   - ML failure  → 5xx / invalid body falls back to rule-based, never fails
 *   - fallback    → the HTTP endpoint always returns 200 with the same contract
 *
 * Also checks retries (attempt count on 5xx), batching (one HTTP call per
 * scoreMany), and the health probe. No database or Python service required.
 *
 * Run: npm run verify:ml   (from server/)
 */
import { createServer, type Server } from 'node:http';
import type { AddressInfo, Socket } from 'node:net';

// Env must be set BEFORE any module that reads it (config/env is loaded lazily
// via the dynamic imports in main(), mirroring the other verify scripts).
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://unused:unused@127.0.0.1:1/none?sslmode=disable';

const APP_PORT = 4104;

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

// ── Fake ML service ──────────────────────────────────────────────────────────
type MlMode = 'ok' | 'error' | 'invalid' | 'timeout' | 'down';
let mlMode: MlMode = 'ok';
let scorePostCount = 0;
const openSockets = new Set<Socket>();

/** A valid BiologicalAgeScore with a detectable sentinel biologicalAge (99). */
function sentinelScore(actualAge: number): unknown {
  return {
    actualAge,
    biologicalAge: 99, // impossible for the rule engine → proves the ML path was used
    yearsDelta: 99 - actualAge,
    bmi: 22,
    bmiCategory: 'healthy',
    healthScore: 50,
    netDeltaYears: 0,
    factors: [
      { key: 'ml-sentinel', label: 'ML', detail: 'from model', deltaYears: 0, impact: 'neutral', explanation: 'ml' },
    ],
  };
}

const fakeMl = createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(mlMode === 'down' ? 503 : 200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: mlMode === 'down' ? 'down' : 'ok' }));
    return;
  }
  if (req.url === '/biological-age/score' && req.method === 'POST') {
    scorePostCount += 1;
    if (mlMode === 'timeout') return; // never respond → client aborts on timeout
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      if (mlMode === 'error') {
        res.writeHead(500).end('boom');
        return;
      }
      if (mlMode === 'invalid') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ scores: [{ nonsense: true }] }));
        return;
      }
      const inputs = (JSON.parse(body) as { inputs: { actualAge: number }[] }).inputs;
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ scores: inputs.map((i) => sentinelScore(i.actualAge)) }));
    });
    return;
  }
  res.writeHead(404).end();
});
fakeMl.on('connection', (socket) => {
  openSockets.add(socket);
  socket.on('close', () => openSockets.delete(socket));
});

// ── Fixtures ─────────────────────────────────────────────────────────────────
const sampleInput = {
  actualAge: 40,
  gender: 'male' as const,
  heightCm: 178,
  weightKg: 82,
  exerciseMinutes: 20,
  stepsPerDay: 6000,
  sleepHours: 6.5,
  sleepQuality: 'fair' as const,
  waterLiters: 1.6,
  smoking: 'former' as const,
  alcohol: 'moderate' as const,
  dietQuality: 'average' as const,
  stressLevel: 6,
  screenTimeHours: 5,
  sittingHours: 9,
  occupation: 'desk' as const,
  activityLevel: 'light' as const,
  diabetes: 'none' as const,
  heartDisease: false,
  cholesterol: 'borderline' as const,
  familyHistory: { heartDisease: true, diabetes: false, hypertension: false },
};

const validPayload = { ...sampleInput };

async function post(base: string, path: string, body: unknown): Promise<{ status: number; body: any }> {
  const res = await fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

async function main(): Promise<void> {
  // Dynamic imports (all env-touching modules) after process.env is set.
  const { MlServiceClient } = await import('../src/infrastructure/ml/MlServiceClient');
  const { MlBiologicalAgeScorer } = await import('../src/infrastructure/ml/MlBiologicalAgeScorer');
  const { RuleBasedBiologicalAgeScorer, projectBiologicalAge } = await import('../src/domain/biological-age');
  const { biologicalAgeSchema } = await import('../src/application/biological-age/dto/biological-age.dto');
  const { ProjectBiologicalAge } = await import('../src/application/biological-age/use-cases/ProjectBiologicalAge');
  const { BiologicalAgeController } = await import('../src/interfaces/http/controllers/biological-age.controller');
  const { buildContainer } = await import('../src/container');
  const { createApp } = await import('../src/app');

  // Silence expected fallback WARNs so the pass/fail output stays readable.
  const { logger } = await import('../src/core/logger');
  logger.warn = () => undefined;
  logger.info = () => undefined;

  // Start the fake ML service on an ephemeral port.
  await new Promise<void>((resolve) => fakeMl.listen(0, '127.0.0.1', resolve));
  const mlBase = `http://127.0.0.1:${(fakeMl.address() as AddressInfo).port}`;

  const rule = new RuleBasedBiologicalAgeScorer();
  const ruleScore = await rule.score(sampleInput);
  const client = new MlServiceClient({ baseUrl: mlBase, apiKey: 'test-key', timeoutMs: 300, retries: 1 });
  const mlScorer = new MlBiologicalAgeScorer(client, rule);

  // ── Adapter · ML enabled (success) ───────────────────────────────────────
  console.log('Adapter · ML enabled (success)');
  mlMode = 'ok';
  const okOne = await mlScorer.score(sampleInput);
  check('score() returns the model result (sentinel 99)', okOne.biologicalAge === 99, `got ${okOne.biologicalAge}`);

  scorePostCount = 0;
  const okMany = await mlScorer.scoreMany([sampleInput, sampleInput, sampleInput]);
  check('scoreMany() returns one score per input', okMany.length === 3);
  check('scoreMany() batches into ONE HTTP call', scorePostCount === 1, `got ${scorePostCount} calls`);
  check('all batched results come from the model', okMany.every((s) => s.biologicalAge === 99));

  // ── Adapter · ML failure (5xx) → fallback ────────────────────────────────
  console.log('\nAdapter · ML failure (5xx) → rule-based fallback');
  mlMode = 'error';
  const failOne = await mlScorer.score(sampleInput);
  check('score() never throws on 5xx', true);
  check('falls back to rule-based value', failOne.biologicalAge === ruleScore.biologicalAge, `got ${failOne.biologicalAge}`);
  check('fallback value is NOT the ML sentinel', failOne.biologicalAge !== 99);

  // Retries: a direct client call should attempt 1 + retries times on 5xx.
  scorePostCount = 0;
  const retryClient = new MlServiceClient({ baseUrl: mlBase, apiKey: 'k', timeoutMs: 300, retries: 2 });
  let threw = false;
  try {
    await retryClient.scoreBiologicalAge([sampleInput]);
  } catch {
    threw = true;
  }
  check('client surfaces 5xx as an error (for the adapter to catch)', threw);
  check('retries 5xx: 1 + 2 = 3 attempts', scorePostCount === 3, `got ${scorePostCount}`);

  // ── Adapter · ML invalid body → fallback ─────────────────────────────────
  console.log('\nAdapter · ML invalid response → rule-based fallback');
  mlMode = 'invalid';
  const invalidOne = await mlScorer.score(sampleInput);
  check('invalid model body falls back to rule-based', invalidOne.biologicalAge === ruleScore.biologicalAge);
  check('invalid fallback is a fully valid score', Array.isArray(invalidOne.factors) && invalidOne.factors.length > 0);

  // ── Adapter · ML timeout → fallback ──────────────────────────────────────
  console.log('\nAdapter · ML timeout → rule-based fallback');
  mlMode = 'timeout';
  const startedAt = Date.now();
  const timeoutOne = await mlScorer.score(sampleInput);
  const elapsed = Date.now() - startedAt;
  check('timeout falls back to rule-based value', timeoutOne.biologicalAge === ruleScore.biologicalAge);
  check('timeout resolves within the timeout+retry budget (<2s)', elapsed < 2000, `took ${elapsed}ms`);

  // ── Health probe ─────────────────────────────────────────────────────────
  console.log('\nHealth probe');
  mlMode = 'ok';
  const upHealth = await client.health();
  check('health() reports healthy when the service is up', upHealth.healthy && upHealth.status === 200);
  mlMode = 'down';
  const downHealth = await client.health();
  check('health() reports unhealthy on 503', !downHealth.healthy);

  // ── HTTP integration · same endpoint, both engines ───────────────────────
  const parsed = biologicalAgeSchema.parse(validPayload);
  const pure = await projectBiologicalAge(parsed, rule); // rule-based reference

  const buildAppWith = (scorer: import('../src/domain/biological-age').BiologicalAgeScorer) => {
    const container = buildContainer();
    container.biologicalAgeController = new BiologicalAgeController(new ProjectBiologicalAge(scorer));
    return createApp(container);
  };

  const runHttp = async (
    scorer: import('../src/domain/biological-age').BiologicalAgeScorer,
    fn: (base: string) => Promise<void>,
  ) => {
    const server: Server = createServer(buildAppWith(scorer));
    await new Promise<void>((resolve) => server.listen(APP_PORT, resolve));
    try {
      await fn(`http://127.0.0.1:${APP_PORT}/api`);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  };

  const CONTRACT_KEYS = ['chronologicalAge', 'currentBiologicalAge', 'healthScore', 'difference', 'scenarios', 'drivers', 'recommendations'];
  const hasContract = (data: any): boolean =>
    !!data && CONTRACT_KEYS.every((k) => k in data) &&
    !!data.scenarios?.currentLifestyle && !!data.scenarios?.improvedLifestyle && !!data.scenarios?.optimizedLifestyle &&
    Array.isArray(data.drivers) && Array.isArray(data.recommendations);

  console.log('\nHTTP · POST /api/biological-age/project — ML enabled (success)');
  mlMode = 'ok';
  await runHttp(mlScorer, async (base) => {
    const r = await post(base, '/biological-age/project', validPayload);
    check('ML success → 200', r.status === 200, `got ${r.status}`);
    check('response has the full unchanged contract', hasContract(r.body?.data));
    check('served by the model (currentBiologicalAge = 99 sentinel)', r.body?.data?.currentBiologicalAge === 99);
  });

  console.log('\nHTTP · POST /api/biological-age/project — ML failure → fallback');
  mlMode = 'error';
  await runHttp(mlScorer, async (base) => {
    const r = await post(base, '/biological-age/project', validPayload);
    check('ML failure → request still 200 (never fails)', r.status === 200, `got ${r.status}`);
    check('response has the full unchanged contract', hasContract(r.body?.data));
    check('fallback served rule-based value', r.body?.data?.currentBiologicalAge === pure.score.biologicalAge);
    check('fallback value is not the ML sentinel', r.body?.data?.currentBiologicalAge !== 99);
  });

  console.log('\nHTTP · POST /api/biological-age/project — ML timeout → fallback');
  mlMode = 'timeout';
  await runHttp(mlScorer, async (base) => {
    const r = await post(base, '/biological-age/project', validPayload);
    check('ML timeout → request still 200', r.status === 200, `got ${r.status}`);
    check('fallback served rule-based value', r.body?.data?.currentBiologicalAge === pure.score.biologicalAge);
  });

  console.log('\nHTTP · POST /api/biological-age/project — ML disabled (rule-based)');
  await runHttp(rule, async (base) => {
    const r = await post(base, '/biological-age/project', validPayload);
    check('ML disabled → 200', r.status === 200, `got ${r.status}`);
    check('response has the full unchanged contract', hasContract(r.body?.data));
    check('rule-based value matches the domain engine', r.body?.data?.currentBiologicalAge === pure.score.biologicalAge);
  });

  console.log('\nContainer · ML_ENABLED=false selects the rule-based engine');
  const defaultContainer = buildContainer();
  check('mlHealth is null when ML is disabled', defaultContainer.mlHealth === null);

  // ── Teardown ─────────────────────────────────────────────────────────────
  for (const socket of openSockets) socket.destroy();
  await new Promise<void>((resolve) => fakeMl.close(() => resolve()));
  const { prisma } = await import('../src/infrastructure/database/prisma');
  await prisma.$disconnect().catch(() => undefined);

  console.log('\n──────────────────────────────────────────');
  console.log(`  ${passed} passed, ${failed} failed`);
  if (failed > 0) {
    for (const f of failures) console.log(`   - ${f}`);
    process.exitCode = 1;
  } else {
    console.log('  ✅ ML integration layer verified (enabled / disabled / timeout / failure / fallback).');
  }
}

main().catch((error) => {
  console.error('Verification harness crashed:', error);
  process.exit(1);
});
