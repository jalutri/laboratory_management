import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { MOCK_LIMS_USERS } from '@/services/ssoService';
import type { User, UserRole } from '@/types';

interface RoleContextType {
  currentUser: User;
  currentRole: UserRole;
  switchRole: (role: UserRole) => void;
  hasPermission: (action: string) => boolean;
}

const RoleContext = createContext<RoleContextType | undefined>(undefined);

/**
 * RBAC Permission Matrix
 * Authorization is determined strictly by the mapped LIMS role,
 * completely separate from SSO identity authentication.
 */
const rolePermissions: Record<UserRole, string[]> = {
  viewer: ['samples.view', 'testing.view', 'equipment.view', 'reports.view'],
  analyst: [
    'samples.view',
    'samples.create',
    'samples.edit',
    'testing.view',
    'testing.create',
    'testing.edit',
    'equipment.view',
    'reports.view',
  ],
  supervisor: [
    'samples.view',
    'samples.create',
    'samples.edit',
    'testing.view',
    'testing.create',
    'testing.edit',
    'testing.verify',
    'approvals.view',
    'approvals.verify',
    'equipment.view',
    'equipment.manage',
    'reports.view',
    'reports.create',
  ],
  manager: [
    'samples.view',
    'samples.create',
    'samples.edit',
    'testing.view',
    'testing.create',
    'testing.edit',
    'testing.verify',
    'approvals.view',
    'approvals.approve',
    'equipment.view',
    'equipment.manage',
    'reports.view',
    'reports.create',
    'reports.approve',
  ],
  admin: [
    'samples.view',
    'samples.create',
    'samples.edit',
    'samples.delete',
    'testing.view',
    'testing.create',
    'testing.edit',
    'testing.verify',
    'approvals.view',
    'approvals.approve',
    'equipment.view',
    'equipment.manage',
    'equipment.delete',
    'reports.view',
    'reports.create',
    'reports.approve',
    'users.view',
    'users.manage',
    'roles.manage',
    'master_data.manage',
    'audit.view',
    'system.manage',
  ],
};

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const { authenticatedUser } = useAuth();
  const [currentRole, setCurrentRole] = useState<UserRole>(
    authenticatedUser?.role ?? 'analyst'
  );

  // Sync active role whenever SSO user changes (e.g. login or logout)
  useEffect(() => {
    if (authenticatedUser) {
      setCurrentRole(authenticatedUser.role);
    }
  }, [authenticatedUser]);

  const currentUser =
    authenticatedUser && authenticatedUser.role === currentRole
      ? authenticatedUser
      : MOCK_LIMS_USERS[currentRole];

  const switchRole = useCallback((role: UserRole) => {
    setCurrentRole(role);
  }, []);

  const hasPermission = useCallback(
    (action: string) => {
      if (authenticatedUser?.permissions && authenticatedUser.role === currentRole) {
        return authenticatedUser.permissions.includes(action);
      }
      return rolePermissions[currentRole]?.includes(action) ?? false;
    },
    [authenticatedUser, currentRole]
  );

  return (
    <RoleContext.Provider value={{ currentUser, currentRole, switchRole, hasPermission }}>
      {children}
    </RoleContext.Provider>
  );
}

export function useRole() {
  const context = useContext(RoleContext);
  if (!context) throw new Error('useRole must be used within RoleProvider');
  return context;
}
