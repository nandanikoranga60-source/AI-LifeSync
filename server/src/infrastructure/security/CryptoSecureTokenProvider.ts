import { createHash, randomBytes } from 'node:crypto';
import type { SecureTokenProvider } from '../../application/auth/ports/SecureTokenProvider';

/** Node crypto implementation: random URL-safe tokens hashed with SHA-256. */
export class CryptoSecureTokenProvider implements SecureTokenProvider {
  constructor(private readonly bytes = 48) {}

  generate(): string {
    return randomBytes(this.bytes).toString('base64url');
  }

  hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
