import { Router } from 'express';
import { ok } from '../utils/http-response';
import { asyncHandler } from '../utils/async-handler';
import { checkDatabase } from '../../../infrastructure/database/prisma';
import type { Container } from '../../../container';

/**
 * Builds the health router. Liveness never touches dependencies; readiness probes
 * (`/db`, `/ml`) report the status of external services so uptime checks and load
 * balancers can gate traffic.
 */
export function createHealthRouter(container: Container): Router {
  const router = Router();

  /** Liveness probe — does not touch any dependency. */
  router.get('/', (_req, res) => {
    ok(res, {
      status: 'ok',
      service: 'ai-lifesync-api',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    });
  });

  /**
   * Readiness probe — pings the database. Returns 503 when the DB is unreachable so
   * load balancers / uptime checks can gate traffic until Supabase is available.
   */
  router.get(
    '/db',
    asyncHandler(async (_req, res) => {
      const db = await checkDatabase();
      res.status(db.ok ? 200 : 503).json({
        status: db.ok ? 'ok' : 'unavailable',
        database: db,
        timestamp: new Date().toISOString(),
      });
    }),
  );

  /**
   * ML inference service probe. Reports "disabled" (200) when ML_ENABLED=false,
   * "ok" (200) when the model service is reachable, or "unavailable" (503) when it
   * is not. Note: an unavailable ML service does NOT break scoring — requests fall
   * back to the rule-based engine — so this is informational for monitoring.
   */
  router.get(
    '/ml',
    asyncHandler(async (_req, res) => {
      const timestamp = new Date().toISOString();
      if (!container.mlHealth) {
        res.status(200).json({ status: 'disabled', ml: { enabled: false }, timestamp });
        return;
      }
      const health = await container.mlHealth();
      res.status(health.healthy ? 200 : 503).json({
        status: health.healthy ? 'ok' : 'unavailable',
        ml: { enabled: true, ...health },
        timestamp,
      });
    }),
  );

  return router;
}
