import type { User } from '../../domain/auth/User';
import type { RefreshTokenRepository } from '../../domain/auth/repositories/RefreshTokenRepository';
import type { AccessTokenService } from './ports/AccessTokenService';
import type { SecureTokenProvider } from './ports/SecureTokenProvider';

export interface IssuedSession {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}

/**
 * Issues a new session: a signed access token plus a fresh, persisted refresh
 * token. Shared by register, login, and refresh use cases.
 */
export class SessionIssuer {
  constructor(
    private readonly accessTokens: AccessTokenService,
    private readonly refreshTokens: RefreshTokenRepository,
    private readonly secureTokens: SecureTokenProvider,
    private readonly refreshTtlMs: number,
  ) {}

  async issue(user: User): Promise<IssuedSession> {
    const access = this.accessTokens.sign({ sub: user.id, email: user.email });

    const refreshToken = this.secureTokens.generate();
    const refreshTokenExpiresAt = new Date(Date.now() + this.refreshTtlMs);
    await this.refreshTokens.create({
      userId: user.id,
      tokenHash: this.secureTokens.hash(refreshToken),
      expiresAt: refreshTokenExpiresAt,
    });

    return {
      accessToken: access.token,
      expiresIn: access.expiresInSeconds,
      refreshToken,
      refreshTokenExpiresAt,
    };
  }
}
