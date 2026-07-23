import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { UnauthorizedError } from '../../../core/errors';
import type { AccessTokenService } from '../../../application/auth/ports/AccessTokenService';

/**
 * Builds middleware that requires a valid Bearer access token and attaches the
 * decoded identity to `req.auth`.
 */
export function createAuthenticate(accessTokens: AccessTokenService): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new UnauthorizedError('Authentication required');
    }
    const token = header.slice('Bearer '.length).trim();
    const payload = accessTokens.verify(token);
    req.auth = { userId: payload.sub, email: payload.email };
    next();
  };
}
