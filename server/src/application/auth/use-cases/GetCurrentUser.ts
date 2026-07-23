import { UnauthorizedError } from '../../../core/errors';
import { toPublicUser, type PublicUser } from '../../../domain/auth/User';
import type { UserRepository } from '../../../domain/auth/repositories/UserRepository';

/** Loads the authenticated user's public profile. */
export class GetCurrentUser {
  constructor(private readonly users: UserRepository) {}

  async execute(userId: string): Promise<PublicUser> {
    const user = await this.users.findById(userId);
    if (!user) throw new UnauthorizedError('Account no longer exists');
    return toPublicUser(user);
  }
}
