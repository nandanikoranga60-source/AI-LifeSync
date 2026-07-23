import { ConflictError } from '../../../core/errors';
import { toPublicUser } from '../../../domain/auth/User';
import type { UserRepository } from '../../../domain/auth/repositories/UserRepository';
import type { PasswordHasher } from '../ports/PasswordHasher';
import { SessionIssuer } from '../SessionIssuer';
import type { AuthResult, RegisterInput } from '../dto/auth.dto';

/** Registers a new local account and returns an authenticated session. */
export class RegisterUser {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly sessions: SessionIssuer,
  ) {}

  async execute(input: RegisterInput): Promise<AuthResult> {
    const existing = await this.users.findByEmail(input.email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await this.hasher.hash(input.password);
    const user = await this.users.create({
      email: input.email,
      name: input.name,
      passwordHash,
      provider: 'LOCAL',
    });

    const session = await this.sessions.issue(user);
    return { user: toPublicUser(user), ...session };
  }
}
