import type { UserRepository } from '../../../domain/auth/repositories/UserRepository';
import type { PasswordResetTokenRepository } from '../../../domain/auth/repositories/PasswordResetTokenRepository';
import type { SecureTokenProvider } from '../ports/SecureTokenProvider';
import type { ForgotPasswordInput } from '../dto/auth.dto';

export interface RequestPasswordResetResult {
  /**
   * The reset token is normally delivered by email. With no mail provider wired,
   * it is returned only outside production so the flow can be exercised.
   */
  devToken?: string;
}

/**
 * Issues a single-use password reset token. Always resolves successfully — it
 * never reveals whether an email is registered.
 */
export class RequestPasswordReset {
  constructor(
    private readonly users: UserRepository,
    private readonly resetTokens: PasswordResetTokenRepository,
    private readonly secureTokens: SecureTokenProvider,
    private readonly ttlMs: number,
    private readonly exposeToken: boolean,
  ) {}

  async execute(input: ForgotPasswordInput): Promise<RequestPasswordResetResult> {
    const user = await this.users.findByEmail(input.email);
    if (!user) return {};

    const token = this.secureTokens.generate();
    await this.resetTokens.create({
      userId: user.id,
      tokenHash: this.secureTokens.hash(token),
      expiresAt: new Date(Date.now() + this.ttlMs),
    });

    return this.exposeToken ? { devToken: token } : {};
  }
}
