import type { Request, Response } from 'express';
import { ok } from '../utils/http-response';
import type { EstimateLabBiologicalAge } from '../../../application/lab-biological-age/use-cases/EstimateLabBiologicalAge';

/**
 * Thin HTTP adapter for the Lab-Based Biological Age feature. No business logic:
 * the model service produces the estimate and the use case returns it unchanged.
 */
export class LabBiologicalAgeController {
  constructor(private readonly estimateLabBiologicalAge: EstimateLabBiologicalAge) {}

  estimate = async (req: Request, res: Response): Promise<void> => {
    // req.body is validated/coerced by the route's validateBody middleware.
    const result = await this.estimateLabBiologicalAge.execute(req.body);
    ok(res, result);
  };
}
