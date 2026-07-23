import { PrismaClient, Prisma } from '@prisma/client';
import { isProduction } from '../../config/env';
import { logger } from '../../core/logger';

/**
 * Single PrismaClient instance. In development the module can be re-evaluated on
 * hot reload, so the client is cached on globalThis to avoid exhausting connections.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: isProduction ? ['error'] : ['warn', 'error'],
  });

if (!isProduction) {
  globalForPrisma.prisma = prisma;
}

/**
 * Turns a raw Prisma connection failure into an actionable message. Supabase/Prisma
 * misconfiguration almost always shows up here, so we map the common cases to hints
 * instead of leaking a stack trace no one can act on.
 */
function describeConnectionError(error: unknown): string {
  if (error instanceof Prisma.PrismaClientInitializationError) {
    const code = error.errorCode;
    if (code === 'P1000') return 'Authentication failed — check the user/password in DATABASE_URL (Supabase → Project Settings → Database).';
    if (code === 'P1001') return 'Cannot reach the database host — verify the Supabase host/port and that the project is not paused.';
    if (code === 'P1002') return 'The database server was reached but timed out — check the port and pooler settings.';
    if (code === 'P1003') return 'The database named in DATABASE_URL does not exist (Supabase uses "postgres").';
    return error.message;
  }
  return error instanceof Error ? error.message : String(error);
}

/**
 * Opens the connection and runs a trivial probe so a bad DATABASE_URL fails loudly
 * at startup instead of on the first request. Throws with a human-readable hint.
 */
export async function connectDatabase(): Promise<void> {
  try {
    await prisma.$connect();
    await prisma.$queryRaw`SELECT 1`;
    logger.info('Database connection established');
  } catch (error) {
    const hint = describeConnectionError(error);
    logger.error('Database connection failed', { hint });
    throw new Error(`Unable to connect to the database. ${hint}`);
  }
}

/** Closes the pool; safe to call more than once (used on graceful shutdown). */
export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect().catch(() => undefined);
}

/**
 * Lightweight readiness probe for the /health/db endpoint. Never throws — returns
 * a status object with round-trip latency so orchestrators can gate traffic.
 */
export async function checkDatabase(): Promise<{ ok: boolean; latencyMs?: number; error?: string }> {
  const start = process.hrtime.bigint();
  try {
    await prisma.$queryRaw`SELECT 1`;
    const latencyMs = Number(process.hrtime.bigint() - start) / 1_000_000;
    return { ok: true, latencyMs: Math.round(latencyMs) };
  } catch (error) {
    return { ok: false, error: describeConnectionError(error) };
  }
}
