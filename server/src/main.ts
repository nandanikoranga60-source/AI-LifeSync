import { createApp } from './app';
import { buildContainer } from './container';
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

  const container = buildContainer();
  const app = createApp(container);

  const server = app.listen(env.PORT, () => {
    logger.info(`AI LifeSync API listening on http://localhost:${env.PORT}`, {
      env: env.NODE_ENV,
    });
  });

  // Non-blocking ML readiness probe. Scoring works regardless (rule-based
  // fallback), so an unreachable model service is a warning, not a startup failure.
  if (container.mlHealth) {
    void container
      .mlHealth()
      .then((health) => {
        if (health.healthy) {
          logger.info('ML inference service reachable', { latencyMs: health.latencyMs });
        } else {
          logger.warn(
            'ML inference service unreachable at startup — requests will fall back to the rule-based engine',
            { error: health.error },
          );
        }
      })
      .catch(() => undefined);
  }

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
