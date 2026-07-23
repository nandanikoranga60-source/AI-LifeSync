export type AuthProvider = 'LOCAL' | 'GOOGLE';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  provider: AuthProvider;
  emailVerified: boolean;
  createdAt: string;
}

export interface SessionResponse {
  user: AuthUser;
  accessToken: string;
  expiresIn: number;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';
