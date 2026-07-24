import { Router } from 'express';
import { asyncHandler } from '../utils/async-handler';
import { validateBody } from '../middlewares/validate';
import { biologicalAgeSchema } from '../../../application/biological-age/dto/biological-age.dto';
import type { BiologicalAgeController } from '../controllers/biological-age.controller';

/**
 * Builds the /biological-age router. The projection is a stateless public
 * calculator (no auth, no persistence in this module).
 */
export function createBiologicalAgeRouter(controller: BiologicalAgeController): Router {
  const router = Router();
  router.post('/project', validateBody(biologicalAgeSchema), asyncHandler(controller.project));
  return router;
}
