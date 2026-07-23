import { Router } from 'express';
import { asyncHandler } from '../utils/async-handler';
import { validateBody } from '../middlewares/validate';
import { wellnessAgeSchema } from '../../../application/wellness/dto/wellness.dto';
import type { WellnessController } from '../controllers/wellness.controller';

/** Builds the /wellness router. The estimate is a stateless public calculator. */
export function createWellnessRouter(controller: WellnessController): Router {
  const router = Router();
  router.post('/estimate', validateBody(wellnessAgeSchema), asyncHandler(controller.estimate));
  return router;
}
