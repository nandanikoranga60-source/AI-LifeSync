import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { tokenStore } from './token-store';
import { setOnAuthCleared } from '@/services/api-client';
import { authApi } from './api';
import type { AuthStatus, AuthUser, LoginPayload, RegisterPayload } from './types';

export interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);
  const bootstrapped = useRef(false);

  const clearAuth = useCallback(() => {
    tokenStore.clear();
    setUser(null);
    setStatus('unauthenticated');
  }, []);

  // Let the API client reset app state if a background refresh fails.
  useEffect(() => {
    setOnAuthCleared(clearAuth);
    return () => setOnAuthCleared(null);
  }, [clearAuth]);

  // On first load, try to restore a session using the httpOnly refresh cookie.
  useEffect(() => {
    if (bootstrapped.current) return;
    bootstrapped.current = true;

    (async () => {
      try {
        const session = await authApi.refresh();
        tokenStore.set(session.accessToken);
        setUser(session.user);
        setStatus('authenticated');
      } catch {
        clearAuth();
      }
    })();
  }, [clearAuth]);

  const login = useCallback(async (payload: LoginPayload) => {
    const session = await authApi.login(payload);
    tokenStore.set(session.accessToken);
    setUser(session.user);
    setStatus('authenticated');
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const session = await authApi.register(payload);
    tokenStore.set(session.accessToken);
    setUser(session.user);
    setStatus('authenticated');
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      clearAuth();
    }
  }, [clearAuth]);

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, login, register, logout }),
    [status, user, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
