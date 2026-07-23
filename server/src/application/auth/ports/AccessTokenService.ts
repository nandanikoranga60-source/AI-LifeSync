export interface AccessTokenPayload {
  sub: string;
  email: string;
}

/** Port for signing/verifying short-lived access tokens (JWT in infrastructure). */
export interface AccessTokenService {
  /** Sign an access token and return the token plus its lifetime in seconds. */
  sign(payload: AccessTokenPayload): { token: string; expiresInSeconds: number };
  /** Verify a token, returning its payload or throwing on invalid/expired tokens. */
  verify(token: string): AccessTokenPayload;
}
