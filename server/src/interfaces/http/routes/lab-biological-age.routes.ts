import { Router } from 'express';
import { asyncHandler } from '../utils/async-handler';
import { validateBody } from '../middlewares/validate';
import { labBiologicalAgeSchema } from '../../../application/lab-biological-age/dto/lab-biological-age.dto';
import type { LabBiologicalAgeController } from '../controllers/lab-biological-age.controller';

/**
 * Builds the /lab-biological-age router — a stateless public calculator, mounted
 * separately from /biological-age (the lifestyle projection) so the two features
 * stay independently addressable and independently deployable.
 */
export function createLabBiologicalAgeRouter(controller: LabBiologicalAgeController): Router {
  const router = Router();
  router.post('/estimate', validateBody(labBiologicalAgeSchema), asyncHandler(controller.estimate));
  return router;
}
