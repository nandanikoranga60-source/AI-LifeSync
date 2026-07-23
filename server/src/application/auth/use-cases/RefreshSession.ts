import { UnauthorizedError } from '../../../core/errors';
import { toPublicUser } from '../../../domain/auth/User';
import type { UserRepository } from '../../../domain/auth/repositories/UserRepository';
import type { RefreshTokenRepository } from '../../../domain/auth/repositories/RefreshTokenRepository';
import type { SecureTokenProvider } from '../ports/SecureTokenProvider';
import { SessionIssuer } from '../SessionIssuer';
import type { AuthResult } from '../dto/auth.dto';

/**
 * Validates a refresh token and rotates it: the presented token is revoked and a
 * brand-new session is issued. Reuse of a revoked/expired token is rejected.
 */
export class RefreshSession {
  constructor(
    private readonly users: UserRepository,
    private readonly refreshTokens: RefreshTokenRepository,
    private readonly secureTokens: SecureTokenProvider,
    private readonly sessions: SessionIssuer,
  ) {}

  async execute(rawToken: string | undefined): Promise<AuthResult> {
    const invalid = new UnauthorizedError('Session expired, please sign in again');
    if (!rawToken) throw invalid;

    const record = await this.refreshTokens.findByHash(this.secureTokens.hash(rawToken));
    if (!record || record.revokedAt || record.expiresAt.getTime() <= Date.now()) {
      throw invalid;
    }

    const user = await this.users.findById(record.userId);
    if (!user) throw invalid;

    // Rotate: revoke the presented token before issuing a replacement.
    await this.refreshTokens.revokeById(record.id);

    const session = await this.sessions.issue(user);
    return { user: toPublicUser(user), ...session };
  }
}
