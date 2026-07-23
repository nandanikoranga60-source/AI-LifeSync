import { Router } from 'express';
import type { Container } from '../../../container';
import { healthRouter } from './health.routes';
import { createAuthRouter } from './auth.routes';
import { createWellnessRouter } from './wellness.routes';

/**
 * API route aggregator. Feature modules mount their routers here as they are built
 * (e.g. /profile, /nutrition, /dashboard).
 */
export function createApiRouter(container: Container): Router {
  const apiRouter = Router();

  apiRouter.use('/health', healthRouter);
  apiRouter.use('/auth', createAuthRouter(container.authController, container.authenticate));
  apiRouter.use('/wellness-age', createWellnessRouter(container.wellnessController));

  return apiRouter;
}
