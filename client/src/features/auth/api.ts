import { apiClient } from '@/services/api-client';
import type { ApiEnvelope } from '@/types';
import type { AuthUser, LoginPayload, RegisterPayload, SessionResponse } from './types';

export const authApi = {
  async register(payload: RegisterPayload): Promise<SessionResponse> {
    const res = await apiClient.post<ApiEnvelope<SessionResponse>>('/auth/register', payload);
    return res.data.data;
  },

  async login(payload: LoginPayload): Promise<SessionResponse> {
    const res = await apiClient.post<ApiEnvelope<SessionResponse>>('/auth/login', payload);
    return res.data.data;
  },

  async refresh(): Promise<SessionResponse> {
    const res = await apiClient.post<ApiEnvelope<SessionResponse>>('/auth/refresh');
    return res.data.data;
  },

  async me(): Promise<AuthUser> {
    const res = await apiClient.get<ApiEnvelope<{ user: AuthUser }>>('/auth/me');
    return res.data.data.user;
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
  },

  async forgotPassword(email: string): Promise<{ message: string; devToken?: string }> {
    const res = await apiClient.post<ApiEnvelope<{ message: string; devToken?: string }>>(
      '/auth/forgot-password',
      { email },
    );
    return res.data.data;
  },

  async resetPassword(token: string, password: string): Promise<{ message: string }> {
    const res = await apiClient.post<ApiEnvelope<{ message: string }>>('/auth/reset-password', {
      token,
      password,
    });
    return res.data.data;
  },
};
