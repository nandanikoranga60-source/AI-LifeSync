import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import { env } from '@/lib/env';
import { tokenStore } from '@/features/auth/token-store';

/**
 * Central Axios instance.
 *  - Attaches the in-memory access token to each request.
 *  - On a 401, transparently refreshes the session once (via the httpOnly cookie)
 *    and retries the original request. Concurrent 401s share one refresh call.
 */
export const apiClient: AxiosInstance = axios.create({
  baseURL: env.apiBaseUrl,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// Bare client used for the refresh call so it doesn't recurse through interceptors.
const refreshClient: AxiosInstance = axios.create({
  baseURL: env.apiBaseUrl,
  withCredentials: true,
});

interface RefreshResponse {
  data: { accessToken: string; expiresIn: number; user: unknown };
}

let refreshPromise: Promise<string | null> | null = null;

/** Registered by the auth provider so a failed refresh can reset app auth state. */
let onAuthCleared: (() => void) | null = null;
export function setOnAuthCleared(handler: (() => void) | null): void {
  onAuthCleared = handler;
}

async function refreshAccessToken(): Promise<string | null> {
  refreshPromise ??= (async () => {
    try {
      const res = await refreshClient.post<RefreshResponse>('/auth/refresh');
      const token = res.data.data.accessToken;
      tokenStore.set(token);
      return token;
    } catch {
      tokenStore.clear();
      onAuthCleared?.();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

apiClient.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const isAuthEndpoint = original?.url?.includes('/auth/');

    if (error.response?.status === 401 && original && !original._retry && !isAuthEndpoint) {
      original._retry = true;
      const token = await refreshAccessToken();
      if (token) {
        original.headers.Authorization = `Bearer ${token}`;
        return apiClient(original);
      }
    }
    return Promise.reject(error);
  },
);

export interface ApiError {
  message: string;
  code?: string;
  details?: unknown;
}

/** Normalize an unknown thrown value into a readable message. */
export function toApiError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as Partial<ApiError> | undefined;
    return {
      message: data?.message ?? error.message ?? 'Request failed',
      code: data?.code,
      details: data?.details,
    };
  }
  if (error instanceof Error) return { message: error.message };
  return { message: 'Unexpected error' };
}
