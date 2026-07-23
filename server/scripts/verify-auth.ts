/**
 * End-to-end verification for the Authentication module.
 *
 * Spins up an in-process Postgres (PGlite) exposed over the wire protocol, points
 * the real app at it, and drives every auth route over HTTP — exactly what a
 * client would do. No Docker or external database required.
 *
 * Run: npm run verify:auth  (from server/)
 */
import { execFileSync } from 'node:child_process';
import { createServer, type Server } from 'node:http';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const PG_PORT = 5433;
const HTTP_PORT = 4100;
const BASE = `http://127.0.0.1:${HTTP_PORT}/api`;

// Configure environment BEFORE importing anything that reads it.
process.env.NODE_ENV = 'development';
process.env.PORT = String(HTTP_PORT);
process.env.DATABASE_URL = `postgresql://postgres:postgres@127.0.0.1:${PG_PORT}/postgres?sslmode=disable&connection_limit=1`;
process.env.JWT_ACCESS_SECRET = 'verify-access-secret-000000000000';
process.env.JWT_REFRESH_SECRET = 'verify-refresh-secret-000000000000';
process.env.JWT_ACCESS_TTL = '15m';
process.env.JWT_REFRESH_TTL = '7d';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';

const here = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(here, '..');

// ── tiny test harness ─────────────────────────────────────────────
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

function getRefreshCookie(res: Response): string | null {
  const cookies = res.headers.getSetCookie();
  for (const c of cookies) {
    const m = /^ls_refresh=([^;]+)/.exec(c);
    if (m && m[1] && m[1].length > 0) return m[1];
  }
  return null;
}

interface CallResult {
  status: number;
  body: any;
  refreshCookie: string | null;
}

async function call(
  method: string,
  pathname: string,
  options: { body?: unknown; token?: string; cookie?: string } = {},
): Promise<CallResult> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.cookie) headers.Cookie = `ls_refresh=${options.cookie}`;

  const res = await fetch(`${BASE}${pathname}`, {
    method,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const text = await res.text();
  let body: any = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  return { status: res.status, body, refreshCookie: getRefreshCookie(res) };
}

async function main(): Promise<void> {
  // 1. Start in-process Postgres (PGlite) over the wire protocol.
  const { PGlite } = await import('@electric-sql/pglite');
  const { PGLiteSocketServer } = await import('@electric-sql/pglite-socket');

  const db = await PGlite.create();

  // 2. Create the schema from the Prisma datamodel (offline DDL generation).
  // Invoke the Prisma CLI's JS entry with the current Node binary (avoids the
  // Windows .cmd spawn restriction in Node 26).
  console.log('› Generating schema DDL from Prisma datamodel…');
  const prismaCli = path.resolve(serverRoot, '..', 'node_modules', 'prisma', 'build', 'index.js');
  const ddl = execFileSync(
    process.execPath,
    [
      prismaCli,
      'migrate',
      'diff',
      '--from-empty',
      '--to-schema-datamodel',
      'prisma/schema.prisma',
      '--script',
    ],
    { cwd: serverRoot, encoding: 'utf8' },
  );
  await db.exec(ddl);
  console.log('  schema created.');

  const pgServer = new PGLiteSocketServer({ db, port: PG_PORT, host: '127.0.0.1' });
  await pgServer.start();
  console.log(`› PGlite socket server on 127.0.0.1:${PG_PORT}`);

  // 3. Boot the real app against that database.
  const { createApp } = await import('../src/app');
  const app = createApp();
  const httpServer: Server = createServer(app);
  await new Promise<void>((resolve) => httpServer.listen(HTTP_PORT, resolve));
  console.log(`› API listening on ${BASE}\n`);

  const email = 'ada@example.com';
  const password = 'Sup3rSecret!';

  try {
    console.log('Health');
    const health = await call('GET', '/health');
    check('GET /health → 200', health.status === 200, `got ${health.status}`);

    console.log('\nRegistration');
    const reg = await call('POST', '/auth/register', {
      body: { name: 'Ada Lovelace', email, password },
    });
    check('POST /auth/register → 201', reg.status === 201, `got ${reg.status}`);
    check('register returns access token', typeof reg.body?.data?.accessToken === 'string');
    check('register sets refresh cookie', reg.refreshCookie !== null);
    check('register returns public user (no passwordHash)', reg.body?.data?.user?.passwordHash === undefined && reg.body?.data?.user?.email === email);
    const accessToken: string = reg.body?.data?.accessToken;

    console.log('\nValidation & conflicts');
    const badEmail = await call('POST', '/auth/register', {
      body: { name: 'X', email: 'not-an-email', password: 'short' },
    });
    check('register invalid body → 422', badEmail.status === 422, `got ${badEmail.status}`);
    const dup = await call('POST', '/auth/register', {
      body: { name: 'Ada', email, password },
    });
    check('duplicate email → 409', dup.status === 409, `got ${dup.status}`);

    console.log('\nProtected route (/auth/me)');
    const meNoToken = await call('GET', '/auth/me');
    check('GET /auth/me without token → 401', meNoToken.status === 401, `got ${meNoToken.status}`);
    const meBadToken = await call('GET', '/auth/me', { token: 'garbage.token.here' });
    check('GET /auth/me with bad token → 401', meBadToken.status === 401, `got ${meBadToken.status}`);
    const me = await call('GET', '/auth/me', { token: accessToken });
    check('GET /auth/me with token → 200', me.status === 200, `got ${me.status}`);
    check('/auth/me returns the right user', me.body?.data?.user?.email === email);

    console.log('\nLogin');
    const wrongPw = await call('POST', '/auth/login', { body: { email, password: 'wrongpass' } });
    check('login wrong password → 401', wrongPw.status === 401, `got ${wrongPw.status}`);
    const unknown = await call('POST', '/auth/login', {
      body: { email: 'nobody@example.com', password },
    });
    check('login unknown email → 401', unknown.status === 401, `got ${unknown.status}`);
    const login = await call('POST', '/auth/login', { body: { email, password } });
    check('login correct → 200', login.status === 200, `got ${login.status}`);
    check('login sets refresh cookie', login.refreshCookie !== null);
    const loginCookie = login.refreshCookie!;

    console.log('\nRefresh rotation');
    const refresh = await call('POST', '/auth/refresh', { cookie: loginCookie });
    check('refresh with valid cookie → 200', refresh.status === 200, `got ${refresh.status}`);
    check('refresh issues a new access token', typeof refresh.body?.data?.accessToken === 'string');
    check('refresh rotates the cookie', refresh.refreshCookie !== null && refresh.refreshCookie !== loginCookie);
    const reuseOld = await call('POST', '/auth/refresh', { cookie: loginCookie });
    check('reusing rotated (old) refresh token → 401', reuseOld.status === 401, `got ${reuseOld.status}`);
    const newCookie = refresh.refreshCookie!;

    console.log('\nLogout');
    const logout = await call('POST', '/auth/logout', { cookie: newCookie });
    check('logout → 200', logout.status === 200, `got ${logout.status}`);
    const refreshAfterLogout = await call('POST', '/auth/refresh', { cookie: newCookie });
    check('refresh after logout → 401', refreshAfterLogout.status === 401, `got ${refreshAfterLogout.status}`);

    console.log('\nPassword reset');
    const forgot = await call('POST', '/auth/forgot-password', { body: { email } });
    check('forgot-password → 200', forgot.status === 200, `got ${forgot.status}`);
    check('forgot-password returns dev token', typeof forgot.body?.data?.devToken === 'string');
    const forgotUnknown = await call('POST', '/auth/forgot-password', {
      body: { email: 'ghost@example.com' },
    });
    check('forgot-password for unknown email → 200 (no leak)', forgotUnknown.status === 200 && forgotUnknown.body?.data?.devToken === undefined);
    const resetToken: string = forgot.body?.data?.devToken;
    const newPassword = 'BrandN3wPass!';
    const badReset = await call('POST', '/auth/reset-password', {
      body: { token: 'invalid-token-xyz', password: newPassword },
    });
    check('reset with bad token → 400', badReset.status === 400, `got ${badReset.status}`);
    const reset = await call('POST', '/auth/reset-password', {
      body: { token: resetToken, password: newPassword },
    });
    check('reset with valid token → 200', reset.status === 200, `got ${reset.status}`);
    const oldPwLogin = await call('POST', '/auth/login', { body: { email, password } });
    check('login with OLD password after reset → 401', oldPwLogin.status === 401, `got ${oldPwLogin.status}`);
    const newPwLogin = await call('POST', '/auth/login', { body: { email, password: newPassword } });
    check('login with NEW password → 200', newPwLogin.status === 200, `got ${newPwLogin.status}`);
    const reusedResetToken = await call('POST', '/auth/reset-password', {
      body: { token: resetToken, password: 'Another1Pass!' },
    });
    check('reusing a spent reset token → 400', reusedResetToken.status === 400, `got ${reusedResetToken.status}`);

    console.log('\n404');
    const notFound = await call('GET', '/does-not-exist');
    check('unknown route → 404', notFound.status === 404, `got ${notFound.status}`);
  } finally {
    httpServer.close();
    // Disconnect Prisma before tearing down the socket so no pooled connection
    // is left dangling (avoids a noisy shutdown log).
    const { prisma } = await import('../src/infrastructure/database/prisma');
    await prisma.$disconnect().catch(() => undefined);
    await pgServer.stop();
    await db.close();
  }

  console.log(`\n──────────────────────────────────────────`);
  console.log(`  ${passed} passed, ${failed} failed`);
  if (failed > 0) {
    console.log('  Failures:');
    for (const f of failures) console.log(`   - ${f}`);
    process.exitCode = 1;
  } else {
    console.log('  ✅ All authentication routes verified.');
  }
}

main().catch((error) => {
  console.error('Verification harness crashed:', error);
  process.exit(1);
});
