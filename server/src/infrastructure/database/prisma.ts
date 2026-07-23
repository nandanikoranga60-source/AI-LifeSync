import { PrismaClient } from '@prisma/client';
import { isProduction } from '../../config/env';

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
