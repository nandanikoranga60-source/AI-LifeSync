import { UnauthorizedError } from '../../../core/errors';
import { toPublicUser } from '../../../domain/auth/User';
import type { UserRepository } from '../../../domain/auth/repositories/UserRepository';
import type { PasswordHasher } from '../ports/PasswordHasher';
import { SessionIssuer } from '../SessionIssuer';
import type { AuthResult, LoginInput } from '../dto/auth.dto';

/** Authenticates a local account with email + password. */
export class LoginUser {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly sessions: SessionIssuer,
  ) {}

  async execute(input: LoginInput): Promise<AuthResult> {
    const invalid = new UnauthorizedError('Invalid email or password');

    const user = await this.users.findByEmail(input.email);
    // Guard against accounts without a local password (OAuth-only) and unknown emails.
    if (!user || !user.passwordHash) throw invalid;

    const ok = await this.hasher.compare(input.password, user.passwordHash);
    if (!ok) throw invalid;

    const session = await this.sessions.issue(user);
    return { user: toPublicUser(user), ...session };
  }
}
