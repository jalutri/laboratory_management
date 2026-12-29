import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import authService from '@/services/authService';
import { simulatedSsoAdapter } from '@/services/ssoService';
import type {
  SessionStatus,
  SsoAuthResult,
  SsoIdentityClaims,
  SsoProtocol,
  User,
  UserRole,
} from '@/types';

const SESSION_STORAGE_KEY = 'lims_bmi_sso_session';

interface StoredSession {
  user: User;
  identity: SsoIdentityClaims;
  expiresAt: string;
}

interface SignInOptions {
  protocol?: SsoProtocol;
  targetRole?: UserRole;
  simulateFailure?: 'idp_error' | 'unprovisioned' | 'inactive';
}

interface AuthContextType {
  isAuthenticated: boolean;
  sessionStatus: SessionStatus;
  authenticatedUser: User | null;
  ssoIdentity: SsoIdentityClaims | null;
  sessionExpiresAt: string | null;
  authMode: 'simulated' | 'enterprise';
  isAuthenticating: boolean;
  authError: string | null;
  loginWithCredentials: (
    email: string,
    password: string
  ) => Promise<{ success: boolean; errorMessage?: string }>;
  signInWithCompanyAccount: (options?: SignInOptions) => Promise<SsoAuthResult>;
  logout: () => Promise<void>;
  simulateSessionExpiration: () => void;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function loadStoredSession(): StoredSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSession;
    if (new Date(parsed.expiresAt).getTime() <= Date.now()) {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [initialSession] = useState<StoredSession | null>(() => loadStoredSession());

  const [authenticatedUser, setAuthenticatedUser] = useState<User | null>(
    initialSession?.user ?? null
  );
  const [ssoIdentity, setSsoIdentity] = useState<SsoIdentityClaims | null>(
    initialSession?.identity ?? null
  );
  const [sessionExpiresAt, setSessionExpiresAt] = useState<string | null>(
    initialSession?.expiresAt ?? null
  );
  const [sessionStatus, setSessionStatus] = useState<SessionStatus>(
    initialSession ? 'authenticated' : 'unauthenticated'
  );
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Validate existing Sanctum token with backend /auth/me on mount
  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!token) return;

    let active = true;
    authService
      .me()
      .then((res) => {
        if (!active || !res.data?.data) return;
        const user = res.data.data;
        const identity: SsoIdentityClaims = {
          subject: `lims-${user.id}`,
          email: user.email,
          displayName: user.name,
          department: user.department,
          protocol: 'oauth2',
          authenticatedAt: new Date().toISOString(),
        };
        const expiresAt =
          loadStoredSession()?.expiresAt ??
          new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString();

        sessionStorage.setItem(
          SESSION_STORAGE_KEY,
          JSON.stringify({ user, identity, expiresAt } satisfies StoredSession)
        );
        setAuthenticatedUser(user);
        setSsoIdentity(identity);
        setSessionExpiresAt(expiresAt);
        setSessionStatus('authenticated');
      })
      .catch((err) => {
        if (!active) return;
        if (isAxiosError(err) && err.response?.status === 401) {
          localStorage.removeItem('auth_token');
          sessionStorage.removeItem(SESSION_STORAGE_KEY);
          setAuthenticatedUser(null);
          setSsoIdentity(null);
          setSessionExpiresAt(null);
          setSessionStatus('unauthenticated');
        }
      });

    return () => {
      active = false;
    };
  }, []);

  // Listen for 401 unauthorized events from Axios interceptor
  useEffect(() => {
    const handleUnauthorized = () => {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      setAuthenticatedUser(null);
      setSsoIdentity(null);
      setSessionExpiresAt(null);
      setSessionStatus('expired');
      setAuthError('Your session has expired or is invalid. Please sign in again.');
    };

    window.addEventListener('lims:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('lims:unauthorized', handleUnauthorized);
  }, []);

  // Periodically check session expiration while authenticated
  useEffect(() => {
    if (sessionStatus !== 'authenticated' || !sessionExpiresAt) return;

    const checkExpiry = () => {
      if (new Date(sessionExpiresAt).getTime() <= Date.now()) {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
        setAuthenticatedUser(null);
        setSsoIdentity(null);
        setSessionExpiresAt(null);
        setSessionStatus('expired');
        setAuthError('Your SSO session has expired. Please sign in again with your company account.');
      }
    };

    const interval = setInterval(checkExpiry, 15000);
    return () => clearInterval(interval);
  }, [sessionStatus, sessionExpiresAt]);

  const loginWithCredentials = useCallback(async (email: string, password: string) => {
    setIsAuthenticating(true);
    setAuthError(null);
    try {
      const response = await authService.login({ email: email.trim(), password });
      const { user, token } = response.data.data;

      localStorage.setItem('auth_token', token);

      const identity: SsoIdentityClaims = {
        subject: `lims-${user.id}`,
        email: user.email,
        displayName: user.name,
        department: user.department,
        protocol: 'oauth2',
        authenticatedAt: new Date().toISOString(),
      };
      const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString();

      const stored: StoredSession = { user, identity, expiresAt };
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(stored));

      setAuthenticatedUser(user);
      setSsoIdentity(identity);
      setSessionExpiresAt(expiresAt);
      setSessionStatus('authenticated');

      return { success: true };
    } catch (err) {
      let errorMessage = 'Login failed. Please check your email and password.';
      if (isAxiosError(err)) {
        const data = err.response?.data as
          | { message?: string; errors?: Record<string, string[]> }
          | undefined;
        if (data?.errors) {
          const firstFieldError = Object.values(data.errors).flat()[0];
          if (firstFieldError) errorMessage = firstFieldError;
        } else if (data?.message) {
          errorMessage = data.message;
        } else if (!err.response) {
          errorMessage =
            'Cannot reach backend API server. Make sure Laravel server is running at ' +
            (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api');
        }
      }
      setSessionStatus('unauthenticated');
      setAuthError(errorMessage);
      return { success: false, errorMessage };
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  const signInWithCompanyAccount = useCallback(async (options?: SignInOptions) => {
    setIsAuthenticating(true);
    setAuthError(null);
    try {
      const result = await simulatedSsoAdapter.authenticate(options);

      if (!result.success || !result.user || !result.identity || !result.expiresAt) {
        setSessionStatus('unauthenticated');
        setAuthError(result.errorMessage || 'Authentication failed.');
        return result;
      }

      const stored: StoredSession = {
        user: result.user,
        identity: result.identity,
        expiresAt: result.expiresAt,
      };
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(stored));

      setAuthenticatedUser(result.user);
      setSsoIdentity(result.identity);
      setSessionExpiresAt(result.expiresAt);
      setSessionStatus('authenticated');
      return result;
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  const logout = useCallback(async () => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      await authService.logout().catch(() => {});
      localStorage.removeItem('auth_token');
    } else {
      await simulatedSsoAdapter.logout();
    }
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    setAuthenticatedUser(null);
    setSsoIdentity(null);
    setSessionExpiresAt(null);
    setSessionStatus('unauthenticated');
    setAuthError(null);
  }, []);

  const simulateSessionExpiration = useCallback(() => {
    localStorage.removeItem('auth_token');
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    setAuthenticatedUser(null);
    setSsoIdentity(null);
    setSessionExpiresAt(null);
    setSessionStatus('expired');
    setAuthError('Your session has expired. Please sign in again.');
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: sessionStatus === 'authenticated' && Boolean(authenticatedUser),
        sessionStatus,
        authenticatedUser,
        ssoIdentity,
        sessionExpiresAt,
        authMode: simulatedSsoAdapter.mode,
        isAuthenticating,
        authError,
        loginWithCredentials,
        signInWithCompanyAccount,
        logout,
        simulateSessionExpiration,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
