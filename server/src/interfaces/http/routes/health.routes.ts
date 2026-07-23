import { Router } from 'express';
import { ok } from '../utils/http-response';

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
