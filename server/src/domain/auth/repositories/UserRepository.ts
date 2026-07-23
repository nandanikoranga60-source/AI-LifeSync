import type { AuthProvider, User } from '../User';

export interface CreateUserInput {
  email: string;
  name: string;
  passwordHash: string | null;
  provider: AuthProvider;
}

/** Port for user persistence. Implemented in infrastructure by Prisma. */
export interface UserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  create(input: CreateUserInput): Promise<User>;
  updatePassword(userId: string, passwordHash: string): Promise<void>;
}
