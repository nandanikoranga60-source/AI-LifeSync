/**
 * Raw PostgreSQL connectivity probe — isolates "is this a Prisma problem or a
 * database-credential problem?" by connecting with the `pg` driver directly,
 * bypassing Prisma entirely.
 *
 * Usage:  node scripts/db-connect-test.mjs
 * Reads server/.env (no dotenv dependency — parsed inline).
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import pg from 'pg';

const here = dirname(fileURLToPath(import.meta.url));
const envPath = join(here, '..', '.env');

// ── minimal .env parser (KEY=VALUE, ignores comments/blank lines) ────────────
function parseEnv(text) {
  const out = {};
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

// ── mask the password inside a postgres URL for safe printing ────────────────
function maskUrl(url) {
  if (!url) return '(undefined)';
  return url.replace(/(postgres(?:ql)?:\/\/[^:]+:)([^@]*)(@)/, (_m, a, pw, c) => {
    const shown = pw.length <= 2 ? '*'.repeat(pw.length) : pw.slice(0, 1) + '*'.repeat(pw.length - 1);
    return `${a}${shown}${c}  [pw length=${pw.length}]`;
  });
}

async function tryConnect(label, url) {
  console.log(`\n─── ${label} ─────────────────────────────────────────`);
  console.log('URL:', maskUrl(url));
  if (!url) {
    console.log('SKIP: not set');
    return;
  }
  // Strip sslmode (and any query params) from the string so pg does not
  // interpret sslmode=require as verify-full; we control TLS via the ssl option.
  const cleanUrl = url.split('?')[0];
  const client = new pg.Client({
    connectionString: cleanUrl,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 10000,
  });
  const t0 = process.hrtime.bigint();
  try {
    await client.connect();
    const r = await client.query('select current_user, current_database(), version()');
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    console.log(`✅ CONNECTED in ${ms.toFixed(0)}ms`);
    console.log('   current_user   :', r.rows[0].current_user);
    console.log('   current_database:', r.rows[0].current_database);
    console.log('   server version  :', r.rows[0].version.split(' ').slice(0, 2).join(' '));
  } catch (err) {
    console.log('❌ FAILED');
    console.log('   name    :', err.name);
    console.log('   code    :', err.code ?? '(none)');
    console.log('   message :', err.message);
    // pg surfaces auth failures as code 28P01 (invalid_password) / 28000
    if (err.code === '28P01' || err.code === '28000') {
      console.log('   → Postgres rejected the credentials. This is a PASSWORD/USER problem, not Prisma.');
    } else if (err.code === 'ENOTFOUND' || err.code === 'EAI_AGAIN') {
      console.log('   → DNS could not resolve the host. Check the hostname/region.');
    } else if (err.code === 'ETIMEDOUT' || err.code === 'ECONNREFUSED') {
      console.log('   → Reached the network but no server answered. Check port / project paused / IPv6.');
    }
  } finally {
    await client.end().catch(() => {});
  }
}

const env = parseEnv(readFileSync(envPath, 'utf8'));
console.log('Loaded env from:', envPath);
await tryConnect('DATABASE_URL (app / pooler)', env.DATABASE_URL);
await tryConnect('DIRECT_URL (migrations)', env.DIRECT_URL);
console.log('\nDone.');
