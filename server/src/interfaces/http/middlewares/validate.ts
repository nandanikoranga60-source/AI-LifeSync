import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ZodTypeAny, z } from 'zod';

/**
 * Validates and parses `req.body` against a zod schema, replacing it with the
 * typed, coerced result. Zod errors bubble to the central error handler (422).
 */
export function validateBody<Schema extends ZodTypeAny>(schema: Schema): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    req.body = schema.parse(req.body) as z.infer<Schema>;
    next();
  };
}
