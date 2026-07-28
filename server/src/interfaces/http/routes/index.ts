import { Router } from 'express';
import type { Container } from '../../../container';
import { createHealthRouter } from './health.routes';
import { createAuthRouter } from './auth.routes';
import { createWellnessRouter } from './wellness.routes';
import { createBiologicalAgeRouter } from './biological-age.routes';
import { createLabBiologicalAgeRouter } from './lab-biological-age.routes';

/**
 * API route aggregator. Feature modules mount their routers here as they are built
 * (e.g. /profile, /nutrition, /dashboard).
 *
 * Note the two independent biological-age features:
 *   /biological-age      lifestyle projection, computed in-process (rule-based)
 *   /lab-biological-age  clinical lab values, scored by the Random-Forest model
 * They share no code and neither falls back to the other.
 */
export function createApiRouter(container: Container): Router {
  const apiRouter = Router();

  apiRouter.use('/health', createHealthRouter(container));
  apiRouter.use('/auth', createAuthRouter(container.authController, container.authenticate));
  apiRouter.use('/wellness-age', createWellnessRouter(container.wellnessController));
  apiRouter.use('/biological-age', createBiologicalAgeRouter(container.biologicalAgeController));

  // Lab-Based Biological Age — a SEPARATE feature backed by the Random-Forest
  // model, mounted on its own path. Skipped entirely when disabled, so the
  // lifestyle projection above is unaffected either way.
  if (container.labBiologicalAgeController) {
    apiRouter.use(
      '/lab-biological-age',
      createLabBiologicalAgeRouter(container.labBiologicalAgeController),
    );
  }

  return apiRouter;
}
