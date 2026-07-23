/**
 * Zero-setup local database for development.
 *
 * Runs an in-process Postgres (PGlite) exposed over the Postgres wire protocol so
 * the normal dev server can connect with a plain `postgresql://` URL — no Docker,
 * no Supabase. Data lives in memory and resets when this process is restarted.
 *
 * Run: npm run dev:db  (from server/)  — then point DATABASE_URL at 127.0.0.1:5433.
 */
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const PG_PORT = Number(process.env.DEV_DB_PORT ?? 5433);
const here = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(here, '..');

async function main(): Promise<void> {
  const { PGlite } = await import('@electric-sql/pglite');
  const { PGLiteSocketServer } = await import('@electric-sql/pglite-socket');

  const db = await PGlite.create();

  // Create the schema from the current Prisma datamodel (offline DDL generation).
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

  const server = new PGLiteSocketServer({ db, port: PG_PORT, host: '127.0.0.1' });
  await server.start();

  console.log(`\n  🗄️  Dev database ready (in-memory PGlite)`);
  console.log(`     postgresql://postgres:postgres@127.0.0.1:${PG_PORT}/postgres`);
  console.log(`     Schema applied from prisma/schema.prisma. Data resets on restart.\n`);

  const shutdown = async (): Promise<void> => {
    await server.stop().catch(() => undefined);
    await db.close().catch(() => undefined);
    process.exit(0);
  };
  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());
}

main().catch((error) => {
  console.error('dev-db failed to start:', error);
  process.exit(1);
});
