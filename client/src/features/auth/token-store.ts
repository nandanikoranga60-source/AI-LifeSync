/**
 * In-memory access-token store. The access token is deliberately NOT persisted to
 * localStorage — it lives only in memory and is re-obtained on reload via the
 * httpOnly refresh cookie. This limits the blast radius of XSS.
 */
let accessToken: string | null = null;

export const tokenStore = {
  get: (): string | null => accessToken,
  set: (token: string | null): void => {
    accessToken = token;
  },
  clear: (): void => {
    accessToken = null;
  },
};
