import { delay } from '@/utils/helpers';
import type {
  SsoAuthResult,
  SsoIdentityClaims,
  SsoProtocol,
  SsoProviderConfig,
  User,
  UserRole,
} from '@/types';

/**
 * SSO Auth Adapter Interface
 *
 * Designed to keep authentication (identity verification via OIDC, OAuth 2.0,
 * or SAML 2.0) strictly separate from LIMS authorization (RBAC).
 *
 * Enterprise IdP details (URLs, client credentials, tenant IDs) are intentionally
 * omitted and must be supplied by the company's IT team via backend / environment
 * configuration when ready.
 */
export interface SsoAuthAdapter {
  readonly mode: 'simulated' | 'enterprise';
  authenticate(options?: {
    protocol?: SsoProtocol;
    targetRole?: UserRole;
    simulateFailure?: 'idp_error' | 'unprovisioned' | 'inactive';
  }): Promise<SsoAuthResult>;
  logout(): Promise<void>;
}

/**
 * Mock LIMS user directory representing accounts provisioned in the LIMS database.
 * SSO only verifies identity (email/subject); LIMS maps that identity to an
 * existing account and derives permissions strictly from its assigned LIMS role.
 */
export const MOCK_LIMS_USERS: Record<UserRole, User> = {
  analyst: {
    id: '1',
    name: 'Sarah Johnson',
    email: 'sarah.j@bmi.co.id',
    role: 'analyst',
    department: 'Laboratory',
    isActive: true,
    createdAt: '2024-01-15',
  },
  supervisor: {
    id: '2',
    name: 'Dr. Ahmad Hidayat',
    email: 'ahmad.h@bmi.co.id',
    role: 'supervisor',
    department: 'Laboratory',
    isActive: true,
    createdAt: '2023-06-01',
  },
  manager: {
    id: '3',
    name: 'Ir. Dewi Susanto',
    email: 'dewi.s@bmi.co.id',
    role: 'manager',
    department: 'QA/QC',
    isActive: true,
    createdAt: '2022-03-10',
  },
  admin: {
    id: '4',
    name: 'Budi Pratama',
    email: 'budi.p@bmi.co.id',
    role: 'admin',
    department: 'IT',
    isActive: true,
    createdAt: '2022-01-01',
  },
  viewer: {
    id: '5',
    name: 'Rina Kusuma',
    email: 'rina.k@bmi.co.id',
    role: 'viewer',
    department: 'Management',
    isActive: true,
    createdAt: '2024-04-01',
  },
};

/**
 * Maps a verified corporate SSO identity to an existing LIMS user account.
 * Never auto-grants admin or approval roles solely because SSO succeeded.
 */
export function mapIdentityToLimsUser(
  claims: SsoIdentityClaims
): { user?: User; errorCode?: 'UNPROVISIONED_ACCOUNT' | 'ACCOUNT_INACTIVE'; errorMessage?: string } {
  const allUsers = Object.values(MOCK_LIMS_USERS);
  const matched = allUsers.find(
    (u) => u.email.toLowerCase() === claims.email.toLowerCase()
  );

  if (!matched) {
    return {
      errorCode: 'UNPROVISIONED_ACCOUNT',
      errorMessage: `Corporate account "${claims.email}" was authenticated by the Identity Provider, but no authorized LIMS user account exists. Please contact your System Administrator for role provisioning.`,
    };
  }

  if (!matched.isActive) {
    return {
      errorCode: 'ACCOUNT_INACTIVE',
      errorMessage: `Your LIMS account (${matched.email}) is currently inactive. Please contact your System Administrator.`,
    };
  }

  return { user: matched };
}

/**
 * Prototype Simulated SSO Adapter
 * Clearly separated from EnterpriseSsoAdapter for early-stage development.
 */
export const simulatedSsoAdapter: SsoAuthAdapter = {
  mode: 'simulated',

  async authenticate(options) {
    await delay(500);
    const protocol: SsoProtocol = options?.protocol ?? 'oidc';

    if (options?.simulateFailure === 'idp_error') {
      return {
        success: false,
        errorCode: 'IDP_ERROR',
        errorMessage:
          'Identity Provider authentication failed or was cancelled. Please verify your corporate credentials and try again.',
      };
    }

    if (options?.simulateFailure === 'unprovisioned') {
      const unprovisionedClaims: SsoIdentityClaims = {
        subject: 'corp-ext-9999',
        email: 'guest.employee@bmi.co.id',
        displayName: 'Unprovisioned Employee',
        department: 'Operations',
        protocol,
        authenticatedAt: new Date().toISOString(),
      };
      const mapping = mapIdentityToLimsUser(unprovisionedClaims);
      return {
        success: false,
        identity: unprovisionedClaims,
        errorCode: mapping.errorCode,
        errorMessage: mapping.errorMessage,
      };
    }

    const targetRole: UserRole = options?.targetRole ?? 'analyst';
    const targetUser = MOCK_LIMS_USERS[targetRole];

    const claims: SsoIdentityClaims = {
      subject: `corp-uid-${targetUser.id}`,
      email: targetUser.email,
      displayName: targetUser.name,
      department: targetUser.department,
      protocol,
      authenticatedAt: new Date().toISOString(),
    };

    const mapping = mapIdentityToLimsUser(claims);
    if (!mapping.user) {
      return {
        success: false,
        identity: claims,
        errorCode: mapping.errorCode,
        errorMessage: mapping.errorMessage,
      };
    }

    // 8-hour simulated session lifetime
    const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString();

    return {
      success: true,
      identity: claims,
      user: mapping.user,
      expiresAt,
    };
  },

  async logout() {
    await delay(150);
  },
};

/**
 * Enterprise SSO Adapter Stub (OIDC / OAuth 2.0 / SAML 2.0)
 *
 * To be connected by the IT team once corporate IdP metadata, client ID,
 * and Laravel backend SSO callback endpoints are available.
 */
export function createEnterpriseSsoAdapter(
  _config: SsoProviderConfig
): SsoAuthAdapter {
  return {
    mode: 'enterprise',
    async authenticate() {
      return {
        success: false,
        errorCode: 'IDP_NOT_CONFIGURED',
        errorMessage:
          'Enterprise Identity Provider (OIDC/OAuth 2.0/SAML 2.0) is not yet configured. Please contact the IT team.',
      };
    },
    async logout() {
      // Redirect to backend / IdP end_session_endpoint when configured
    },
  };
}
