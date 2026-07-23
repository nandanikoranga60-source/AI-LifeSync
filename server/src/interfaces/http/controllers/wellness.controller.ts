import type { Request, Response } from 'express';
import { ok } from '../utils/http-response';
import type { EstimateWellnessAge } from '../../../application/wellness/use-cases/EstimateWellnessAge';

export class WellnessController {
  constructor(private readonly estimateWellnessAge: EstimateWellnessAge) {}

  estimate = async (req: Request, res: Response): Promise<void> => {
    // req.body is validated/coerced by the route's validateBody middleware.
    const result = this.estimateWellnessAge.execute(req.body);
    ok(res, result);
  };
}
