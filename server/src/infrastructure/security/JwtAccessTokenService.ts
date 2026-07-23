import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '../../core/errors';
import { parseDurationMs } from '../../core/duration';
import type {
  AccessTokenPayload,
  AccessTokenService,
} from '../../application/auth/ports/AccessTokenService';

/** JWT (HS256) implementation of the AccessTokenService port. */
export class JwtAccessTokenService implements AccessTokenService {
  private readonly expiresInSeconds: number;

  constructor(
    private readonly secret: string,
    ttl: string,
  ) {
    // Use a numeric (seconds) lifetime to avoid jsonwebtoken's StringValue typing.
    this.expiresInSeconds = Math.floor(parseDurationMs(ttl) / 1000);
  }

  sign(payload: AccessTokenPayload): { token: string; expiresInSeconds: number } {
    const token = jwt.sign({ sub: payload.sub, email: payload.email }, this.secret, {
      expiresIn: this.expiresInSeconds,
    });
    return { token, expiresInSeconds: this.expiresInSeconds };
  }

  verify(token: string): AccessTokenPayload {
    try {
      const decoded = jwt.verify(token, this.secret);
      if (
        typeof decoded !== 'object' ||
        decoded === null ||
        typeof decoded.sub !== 'string' ||
        typeof (decoded as { email?: unknown }).email !== 'string'
      ) {
        throw new UnauthorizedError('Invalid access token');
      }
      return { sub: decoded.sub, email: (decoded as { email: string }).email };
    } catch (error) {
      if (error instanceof UnauthorizedError) throw error;
      throw new UnauthorizedError('Invalid or expired access token');
    }
  }
}
