import { Router } from 'express';
import { ok } from '../utils/http-response';
import { asyncHandler } from '../utils/async-handler';
import { checkDatabase } from '../../../infrastructure/database/prisma';

export const healthRouter = Router();

/** Liveness probe — does not touch the database. */
healthRouter.get('/', (_req, res) => {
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
healthRouter.get(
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
