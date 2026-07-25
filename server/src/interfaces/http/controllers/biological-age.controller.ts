import type { Request, Response } from 'express';
import { ok } from '../utils/http-response';
import { toBiologicalAgeResponse } from '../../../application/biological-age/mappers/biological-age.mapper';
import type { ProjectBiologicalAge } from '../../../application/biological-age/use-cases/ProjectBiologicalAge';

/**
 * Thin HTTP adapter. No business logic: it hands the validated body to the use
 * case and maps the domain result to the API response. All calculation lives in
 * the domain/use-case layer.
 */
export class BiologicalAgeController {
  constructor(private readonly projectBiologicalAge: ProjectBiologicalAge) {}

  project = async (req: Request, res: Response): Promise<void> => {
    // req.body is validated/coerced by the route's validateBody middleware.
    const result = await this.projectBiologicalAge.execute(req.body);
    ok(res, toBiologicalAgeResponse(result));
  };
}
