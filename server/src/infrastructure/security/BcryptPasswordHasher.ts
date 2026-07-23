import bcrypt from 'bcryptjs';
import type { PasswordHasher } from '../../application/auth/ports/PasswordHasher';

/** bcrypt implementation of the PasswordHasher port. */
export class BcryptPasswordHasher implements PasswordHasher {
  constructor(private readonly rounds = 12) {}

  hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, this.rounds);
  }

  compare(plain: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plain, hash);
  }
}
