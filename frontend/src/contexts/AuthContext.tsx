import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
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
    await simulatedSsoAdapter.logout();
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    setAuthenticatedUser(null);
    setSsoIdentity(null);
    setSessionExpiresAt(null);
    setSessionStatus('unauthenticated');
    setAuthError(null);
  }, []);

  const simulateSessionExpiration = useCallback(() => {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    setAuthenticatedUser(null);
    setSsoIdentity(null);
    setSessionExpiresAt(null);
    setSessionStatus('expired');
    setAuthError('Your SSO session has expired. Please sign in again with your company account.');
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
