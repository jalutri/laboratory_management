import api from './api';
import type { ApiResponse, SsoProtocol, User } from '@/types';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthPayload {
  user: User;
  token: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  newPasswordConfirmation: string;
}

/**
 * Backend Auth & Enterprise SSO API Service
 * Prepared for Laravel RESTful API + Enterprise IdP (OIDC / OAuth 2.0 / SAML 2.0).
 */
export const authService = {
  login: (credentials: LoginCredentials) =>
    api.post<ApiResponse<AuthPayload>>('/auth/login', credentials),

  /** Initiates enterprise SSO redirect/handshake via backend */
  initiateSso: (protocol: SsoProtocol) =>
    api.get<ApiResponse<{ redirectUrl: string }>>('/auth/sso/redirect', {
      params: { protocol },
    }),

  /** Exchanges SSO callback code/assertion for LIMS session & mapped RBAC user */
  handleSsoCallback: (payload: { protocol: SsoProtocol; code?: string; samlResponse?: string }) =>
    api.post<ApiResponse<AuthPayload>>('/auth/sso/callback', payload),

  logout: () => api.post<ApiResponse<null>>('/auth/logout'),

  me: () => api.get<ApiResponse<User>>('/auth/me'),

  refreshToken: () => api.post<ApiResponse<{ token: string }>>('/auth/refresh'),

  updateProfile: (data: Partial<User>) =>
    api.put<ApiResponse<User>>('/auth/profile', data),

  changePassword: (data: ChangePasswordPayload) =>
    api.post<ApiResponse<null>>('/auth/change-password', data),
};

export default authService;
