import { BadRequestError } from '../../../core/errors';
import type { UserRepository } from '../../../domain/auth/repositories/UserRepository';
import type { PasswordResetTokenRepository } from '../../../domain/auth/repositories/PasswordResetTokenRepository';
import type { RefreshTokenRepository } from '../../../domain/auth/repositories/RefreshTokenRepository';
import type { PasswordHasher } from '../ports/PasswordHasher';
import type { SecureTokenProvider } from '../ports/SecureTokenProvider';
import type { ResetPasswordInput } from '../dto/auth.dto';

/**
 * Consumes a valid reset token, sets a new password, and revokes all existing
 * refresh tokens so any active sessions are invalidated.
 */
export class ResetPassword {
  constructor(
    private readonly users: UserRepository,
    private readonly resetTokens: PasswordResetTokenRepository,
    private readonly refreshTokens: RefreshTokenRepository,
    private readonly hasher: PasswordHasher,
    private readonly secureTokens: SecureTokenProvider,
  ) {}

  async execute(input: ResetPasswordInput): Promise<void> {
    const invalid = new BadRequestError('This reset link is invalid or has expired');

    const record = await this.resetTokens.findByHash(this.secureTokens.hash(input.token));
    if (!record || record.usedAt || record.expiresAt.getTime() <= Date.now()) {
      throw invalid;
    }

    const passwordHash = await this.hasher.hash(input.password);
    await this.users.updatePassword(record.userId, passwordHash);
    await this.resetTokens.markUsed(record.id);
    await this.refreshTokens.revokeAllForUser(record.userId);
  }
}
