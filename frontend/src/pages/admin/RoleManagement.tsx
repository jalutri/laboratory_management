import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { DEFAULT_ROLE_PERMISSIONS, useRole } from '@/contexts/RoleContext';
import userService from '@/services/userService';
import type { Role, UserRole } from '@/types';

interface PermissionColumn {
  label: string;
  permission: string;
  extraPermissions?: string[];
  alwaysOn?: boolean;
}

interface FeatureRow {
  id: string;
  label: string;
  path: string;
  columns: PermissionColumn[];
}

interface PermissionGroup {
  id: string;
  title: string;
  features: FeatureRow[];
}

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: 'admin', label: 'Admin' },
  { value: 'analyst', label: 'Analis' },
  { value: 'supervisor', label: 'Supervisor' },
  { value: 'manager', label: 'QA/QC Manager' },
  { value: 'viewer', label: 'Viewer' },
];

const PERMISSION_GROUPS: PermissionGroup[] = [
  {
    id: 'main',
    title: 'MAIN',
    features: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        path: '/dashboard',
        columns: [{ label: 'Read', permission: '', alwaysOn: true }],
      },
      {
        id: 'samples',
        label: 'Sample Registration',
        path: '/samples',
        columns: [
          { label: 'Read', permission: 'samples.view' },
          { label: 'Create', permission: 'samples.create' },
          { label: 'Update', permission: 'samples.edit' },
          { label: 'Delete', permission: 'samples.delete' },
        ],
      },
      {
        id: 'microbiology',
        label: 'Microbiology Testing',
        path: '/testing/microbiology',
        columns: [
          { label: 'Read', permission: 'testing.view' },
          { label: 'Create', permission: 'testing.create' },
          { label: 'Update', permission: 'testing.edit' },
        ],
      },
      {
        id: 'chemical-physical',
        label: 'Chemical & Physical Testing',
        path: '/testing/chemical-physical',
        columns: [
          { label: 'Read', permission: 'testing.view' },
          { label: 'Create', permission: 'testing.create' },
          { label: 'Update', permission: 'testing.edit' },
        ],
      },
      {
        id: 'result-verification',
        label: 'Result Verification',
        path: '/approvals',
        columns: [
          { label: 'Read', permission: 'approvals.view' },
          {
            label: 'Approve',
            permission: 'approvals.verify',
            extraPermissions: ['testing.verify'],
          },
        ],
      },
      {
        id: 'final-approval',
        label: 'Final Approval',
        path: '/approvals/history',
        columns: [{ label: 'Approve', permission: 'approvals.approve' }],
      },
    ],
  },
  {
    id: 'management',
    title: 'MANAGEMENT',
    features: [
      {
        id: 'equipment',
        label: 'Equipment Inventory',
        path: '/equipment',
        columns: [
          { label: 'Read', permission: 'equipment.view' },
          { label: 'Manage', permission: 'equipment.manage' },
          { label: 'Delete', permission: 'equipment.delete' },
        ],
      },
      {
        id: 'calibration',
        label: 'Calibration Management',
        path: '/equipment/calibration',
        columns: [
          { label: 'Read', permission: 'equipment.view' },
          { label: 'Manage', permission: 'equipment.manage' },
          { label: 'Delete', permission: 'equipment.delete' },
        ],
      },
      {
        id: 'maintenance',
        label: 'Maintenance Management',
        path: '/equipment/maintenance',
        columns: [
          { label: 'Read', permission: 'equipment.view' },
          { label: 'Manage', permission: 'equipment.manage' },
          { label: 'Delete', permission: 'equipment.delete' },
        ],
      },
      {
        id: 'reports',
        label: 'Laboratory Reports',
        path: '/reports',
        columns: [
          { label: 'Read', permission: 'reports.view' },
          { label: 'Create', permission: 'reports.create' },
          { label: 'Approve', permission: 'reports.approve' },
        ],
      },
    ],
  },
  {
    id: 'system',
    title: 'SYSTEM',
    features: [
      {
        id: 'users',
        label: 'User Management',
        path: '/admin/users',
        columns: [
          { label: 'Read', permission: 'users.view' },
          { label: 'Manage', permission: 'users.manage' },
        ],
      },
      {
        id: 'roles',
        label: 'Role Management',
        path: '/admin/roles',
        columns: [{ label: 'Manage', permission: 'roles.manage' }],
      },
      {
        id: 'master-data',
        label: 'Master Data',
        path: '/admin/master-data',
        columns: [
          { label: 'Read', permission: 'master_data.view' },
          { label: 'Manage', permission: 'master_data.manage' },
        ],
      },
      {
        id: 'audit',
        label: 'Audit Trail',
        path: '/admin/audit-log',
        columns: [{ label: 'Read', permission: 'audit.view' }],
      },
    ],
  },
];

export default function RoleManagement() {
  const { hasPermission } = useRole();
  const [roles, setRoles] = useState<Role[]>([]);
  const [selectedRole, setSelectedRole] = useState<UserRole>('admin');
  const [roleSearch, setRoleSearch] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [rolePermissionsMap, setRolePermissionsMap] = useState<Record<UserRole, string[]>>(() => ({
    ...DEFAULT_ROLE_PERMISSIONS,
  }));
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    main: true,
    management: true,
    system: true,
  });
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    userService
      .getRoles()
      .then((res) => {
        const fetchedRoles = res.data.data || [];
        setRoles(fetchedRoles);
        setRolePermissionsMap((prev) => {
          const next = { ...prev };
          fetchedRoles.forEach((role) => {
            const roleKey = role.name as UserRole;
            if (role.permissions && roleKey in next) {
              next[roleKey] = role.permissions.map((p) => p.name);
            }
          });
          return next;
        });
      })
      .catch(() => {});
  }, []);

  const filteredRoleOptions = useMemo(() => {
    const query = roleSearch.trim().toLowerCase();
    if (!query) return ROLE_OPTIONS;
    return ROLE_OPTIONS.filter(
      (opt) =>
        opt.label.toLowerCase().includes(query) || opt.value.toLowerCase().includes(query)
    );
  }, [roleSearch]);

  if (!hasPermission('roles.manage')) {
    return (
      <Card className="p-8 text-center">
        <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-red-500" />
        <h2 className="text-lg font-semibold">Access Denied</h2>
        <p className="text-sm text-muted-foreground">
          You do not have permission to view Role & Permission Management.
        </p>
      </Card>
    );
  }

  const activePermissions = rolePermissionsMap[selectedRole] ?? [];
  const selectedRoleLabel =
    ROLE_OPTIONS.find((r) => r.value === selectedRole)?.label ?? selectedRole;

  const toggleGroup = (groupId: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  const togglePermission = (col: PermissionColumn, checked: boolean) => {
    if (col.alwaysOn || !col.permission) return;
    setStatusMessage(null);
    const targets = [col.permission, ...(col.extraPermissions ?? [])];
    setRolePermissionsMap((prev) => {
      const current = new Set(prev[selectedRole] ?? []);
      targets.forEach((perm) => {
        if (checked) {
          current.add(perm);
        } else {
          current.delete(perm);
        }
      });
      return {
        ...prev,
        [selectedRole]: Array.from(current),
      };
    });
  };

  const handleResetAll = () => {
    setStatusMessage(null);
    setRolePermissionsMap((prev) => ({
      ...prev,
      [selectedRole]: [...DEFAULT_ROLE_PERMISSIONS[selectedRole]],
    }));
  };

  const handleSave = async () => {
    const roleRecord = roles.find((r) => r.name === selectedRole);
    if (!roleRecord) {
      setStatusMessage({
        type: 'error',
        text: 'Data role dari server belum tersedia. Pastikan backend aktif.',
      });
      return;
    }

    setSaving(true);
    setStatusMessage(null);
    try {
      const res = await userService.updateRolePermissions(
        String(roleRecord.id),
        activePermissions
      );
      const updatedRole = res.data.data;
      if (updatedRole?.permissions) {
        setRoles((prev) =>
          prev.map((r) => (r.id === updatedRole.id ? updatedRole : r))
        );
      }
      setStatusMessage({
        type: 'success',
        text: `Hak akses untuk role ${selectedRoleLabel} berhasil disimpan.`,
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Gagal menyimpan perubahan hak akses ke server.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Hak Akses"
        description="Atur hak akses per modul dan fitur untuk setiap role LIMS"
      />

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold">Manajemen Hak Akses</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Pilih Role</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={roleSearch}
                onChange={(e) => {
                  setRoleSearch(e.target.value);
                  setDropdownOpen(true);
                }}
                onFocus={() => setDropdownOpen(true)}
                onBlur={() => setTimeout(() => setDropdownOpen(false), 150)}
                placeholder="Cari role..."
                className="pl-9"
              />
              {dropdownOpen && (
                <div className="absolute z-20 mt-1 w-full rounded-md border bg-white py-1 shadow-md">
                  {filteredRoleOptions.length === 0 ? (
                    <div className="px-3 py-2 text-sm text-muted-foreground">
                      Role tidak ditemukan
                    </div>
                  ) : (
                    filteredRoleOptions.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onMouseDown={() => {
                          setSelectedRole(opt.value);
                          setRoleSearch('');
                          setDropdownOpen(false);
                          setStatusMessage(null);
                        }}
                        className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-100 ${
                          selectedRole === opt.value
                            ? 'bg-blue-50 font-medium text-blue-700'
                            : 'text-foreground'
                        }`}
                      >
                        <span>{opt.label}</span>
                        <span className="text-xs text-muted-foreground">{opt.value}</span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700 border border-blue-200">
                  {selectedRoleLabel}
                  <button
                    type="button"
                    onClick={() => setDropdownOpen(true)}
                    className="rounded hover:bg-blue-100 p-0.5"
                    aria-label="Ganti role"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleResetAll}
                  className="border-red-300 text-red-600 hover:bg-red-50 hover:text-red-700"
                >
                  <RotateCcw className="mr-1.5 h-4 w-4" />
                  Reset Semua
                </Button>
                <Button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="bg-navy-800 hover:bg-navy-700"
                >
                  <Save className="mr-1.5 h-4 w-4" />
                  {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
                </Button>
              </div>
            </div>
          </div>

          {statusMessage && (
            <div
              className={`flex items-center gap-2 rounded-md border px-3 py-2 text-sm ${
                statusMessage.type === 'success'
                  ? 'border-green-200 bg-green-50 text-green-800'
                  : 'border-red-200 bg-red-50 text-red-800'
              }`}
            >
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600" />
              ) : (
                <ShieldAlert className="h-4 w-4 shrink-0 text-red-600" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}

          <div className="space-y-3">
            {PERMISSION_GROUPS.map((group) => {
              const isExpanded = Boolean(expandedGroups[group.id]);
              return (
                <div key={group.id} className="overflow-hidden rounded-lg border bg-white">
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="flex w-full items-center gap-2 bg-slate-50 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-700 hover:bg-slate-100"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 text-slate-500" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-slate-500" />
                    )}
                    <span>{group.title}</span>
                  </button>

                  {isExpanded && (
                    <div className="divide-y">
                      {group.features.map((feature) => (
                        <div
                          key={feature.id}
                          className="flex flex-col gap-3 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div>
                            <div className="text-sm font-medium text-foreground">
                              {feature.label}
                            </div>
                            <div className="text-xs text-muted-foreground">{feature.path}</div>
                          </div>

                          <div className="flex flex-wrap items-center gap-5">
                            {feature.columns.map((col) => {
                              const checked =
                                col.alwaysOn || activePermissions.includes(col.permission);
                              return (
                                <div
                                  key={`${feature.id}-${col.label}`}
                                  className="flex min-w-[54px] flex-col items-center gap-1.5"
                                >
                                  <span className="text-xs text-muted-foreground">
                                    {col.label}
                                  </span>
                                  <Switch
                                    checked={checked}
                                    disabled={col.alwaysOn}
                                    onCheckedChange={(val) => togglePermission(col, val)}
                                    aria-label={`${feature.label} ${col.label}`}
                                  />
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
