import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../../../core/errors';
import { logger } from '../../../core/logger';
import { isProduction } from '../../../config/env';

/** Terminal error middleware. Maps known errors to clean JSON; hides internals in prod. */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  // next is required for Express to treat this as an error handler.
  _next: NextFunction,
): void {
  if (err instanceof ZodError) {
    res.status(422).json({
      message: 'Validation failed',
      code: 'VALIDATION',
      details: err.flatten(),
    });
    return;
  }

  if (err instanceof AppError) {
    if (!err.isOperational) logger.error(err.message, { stack: err.stack });
    res.status(err.statusCode).json({
      message: err.message,
      code: err.code,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  const error = err instanceof Error ? err : new Error('Unknown error');
  logger.error('Unhandled error', { message: error.message, stack: error.stack });
  res.status(500).json({
    message: isProduction ? 'Internal server error' : error.message,
    code: 'INTERNAL',
  });
}
