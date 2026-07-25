import { Router } from 'express';
import type { Container } from '../../../container';
import { createHealthRouter } from './health.routes';
import { createAuthRouter } from './auth.routes';
import { createWellnessRouter } from './wellness.routes';
import { createBiologicalAgeRouter } from './biological-age.routes';

/**
 * API route aggregator. Feature modules mount their routers here as they are built
 * (e.g. /profile, /nutrition, /dashboard).
 */
export function createApiRouter(container: Container): Router {
  const apiRouter = Router();

  apiRouter.use('/health', createHealthRouter(container));
  apiRouter.use('/auth', createAuthRouter(container.authController, container.authenticate));
  apiRouter.use('/wellness-age', createWellnessRouter(container.wellnessController));
  apiRouter.use('/biological-age', createBiologicalAgeRouter(container.biologicalAgeController));

  return apiRouter;
}
