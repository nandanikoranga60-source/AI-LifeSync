/** Port for password hashing. Implemented with bcrypt in infrastructure. */
export interface PasswordHasher {
  hash(plain: string): Promise<string>;
  compare(plain: string, hash: string): Promise<boolean>;
}
