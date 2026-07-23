/**
 * Port for opaque secret tokens (refresh + password-reset). We store only the
 * hash server-side, so a database leak never exposes usable tokens.
 */
export interface SecureTokenProvider {
  /** Generate a cryptographically random, URL-safe token string. */
  generate(): string;
  /** Deterministically hash a token for storage/lookup. */
  hash(token: string): string;
}
