import type { RefreshTokenRepository } from '../../../domain/auth/repositories/RefreshTokenRepository';
import type { SecureTokenProvider } from '../ports/SecureTokenProvider';

/** Revokes the presented refresh token. Idempotent — unknown tokens are ignored. */
export class LogoutUser {
  constructor(
    private readonly refreshTokens: RefreshTokenRepository,
    private readonly secureTokens: SecureTokenProvider,
  ) {}

  async execute(rawToken: string | undefined): Promise<void> {
    if (!rawToken) return;
    const record = await this.refreshTokens.findByHash(this.secureTokens.hash(rawToken));
    if (record && !record.revokedAt) {
      await this.refreshTokens.revokeById(record.id);
    }
  }
}
