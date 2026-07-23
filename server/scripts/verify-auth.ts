/**
 * End-to-end verification for the Authentication module.
 *
 * Boots the real app against your Supabase database (read from server/.env) and
 * drives every auth route over HTTP — exactly what a client would do. The single
 * test user it creates is deleted before and after the run so the suite is
 * repeatable and leaves no residue in Supabase.
 *
 * Run: npm run verify:auth  (from server/)
 */
// Load server/.env (DATABASE_URL → Supabase) before anything reads the environment.
import 'dotenv/config';
import { createServer, type Server } from 'node:http';

const HTTP_PORT = 4100;
const BASE = `http://127.0.0.1:${HTTP_PORT}/api`;

// Email of the one user this suite creates; removed before and after so runs are
// idempotent and never collide with a leftover row.
const TEST_EMAIL = 'ada@example.com';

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
  // 1. Connect to Supabase and remove any leftover test user so the run is idempotent.
  const { prisma, connectDatabase } = await import('../src/infrastructure/database/prisma');
  await connectDatabase();
  await prisma.user.deleteMany({ where: { email: TEST_EMAIL } });
  console.log('› Connected to Supabase; cleared any prior test user.');

  // 2. Boot the real app against that database.
  const { createApp } = await import('../src/app');
  const app = createApp();
  const httpServer: Server = createServer(app);
  await new Promise<void>((resolve) => httpServer.listen(HTTP_PORT, resolve));
  console.log(`› API listening on ${BASE}\n`);

  const email = TEST_EMAIL;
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
    // Remove the test user (cascades to its tokens) so Supabase is left clean,
    // then close the pool.
    await prisma.user.deleteMany({ where: { email: TEST_EMAIL } }).catch(() => undefined);
    await prisma.$disconnect().catch(() => undefined);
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
