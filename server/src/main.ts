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

  // Non-blocking ML readiness probe. Never a startup failure: the lifestyle
  // scorer falls back to the rule-based engine, and the lab feature simply
  // answers 503 until the service is up.
  if (container.mlHealth) {
    void container
      .mlHealth()
      .then((health) => {
        if (health.healthy) {
          logger.info('ML inference service reachable', {
            url: env.ML_SERVICE_URL,
            latencyMs: health.latencyMs,
          });
        } else {
          // State the consequence precisely. Lab-Based Biological Age has no
          // fallback, so an unreachable service means /lab-biological-age fails
          // outright — reporting a rule-based fallback there would be wrong and
          // would send whoever reads this log looking in the wrong place.
          logger.warn('ML inference service unreachable at startup', {
            url: env.ML_SERVICE_URL,
            error: health.error,
            impact: env.LAB_BIO_AGE_ENABLED
              ? 'POST /api/lab-biological-age/estimate will return 503 until it is running (see ml/README.md)'
              : 'biological-age scoring falls back to the rule-based engine',
          });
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
