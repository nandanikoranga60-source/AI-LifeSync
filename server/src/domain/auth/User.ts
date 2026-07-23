/** Authentication provider for an account. Mirrors the Prisma enum. */
export type AuthProvider = 'LOCAL' | 'GOOGLE';

/** Full user as persisted. `passwordHash` is null for OAuth-only accounts. */
export interface User {
  id: string;
  email: string;
  passwordHash: string | null;
  name: string;
  provider: AuthProvider;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/** User shape that is safe to return over the API (no secrets). */
export interface PublicUser {
  id: string;
  email: string;
  name: string;
  provider: AuthProvider;
  emailVerified: boolean;
  createdAt: Date;
}

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    provider: user.provider,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
  };
}
