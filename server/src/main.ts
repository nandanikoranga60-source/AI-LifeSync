import { createApp } from './app';
import { env } from './config/env';
import { logger } from './core/logger';
import { connectDatabase, disconnectDatabase } from './infrastructure/database/prisma';

async function bootstrap(): Promise<void> {
  // Verify the database is reachable before accepting traffic, so misconfiguration
  // surfaces at startup with a clear message rather than on the first request.
  // Degrade gracefully instead of exiting: stateless endpoints (e.g. the wellness-age
  // calculator) must still serve when the DB is paused/unreachable.
  try {
    await connectDatabase();
  } catch (error) {
    logger.warn('Database unreachable — starting in degraded mode (DB-backed routes will fail)', {
      message: error instanceof Error ? error.message : String(error),
    });
  }

  const app = createApp();

  const server = app.listen(env.PORT, () => {
    logger.info(`AI LifeSync API listening on http://localhost:${env.PORT}`, {
      env: env.NODE_ENV,
    });
  });

  const shutdown = async (signal: string): Promise<void> => {
    logger.info(`Received ${signal}, shutting down gracefully`);
    server.close();
    await disconnectDatabase();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch((error) => {
  logger.error('Failed to start server', {
    message: error instanceof Error ? error.message : String(error),
  });
  process.exit(1);
});
