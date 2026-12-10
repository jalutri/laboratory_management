import { useEffect, useState } from 'react';
import { Info, ShieldAlert } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getRoles } from '@/services/mockApi';
import { useRole } from '@/contexts/RoleContext';
import type { Role } from '@/types';

const MODULES = ['Samples', 'Testing', 'Approvals', 'Equipment', 'Reports', 'Users', 'System'];
const ACTIONS = ['view', 'create', 'edit', 'delete', 'approve'];

const MATRIX: Record<string, Record<string, string[]>> = {
  analyst: {
    Samples: ['view', 'create', 'edit'],
    Testing: ['view', 'create', 'edit'],
    Approvals: [],
    Equipment: ['view'],
    Reports: ['view'],
    Users: [],
    System: [],
  },
  supervisor: {
    Samples: ['view', 'create', 'edit'],
    Testing: ['view', 'create', 'edit'],
    Approvals: ['view', 'approve'],
    Equipment: ['view', 'create', 'edit'],
    Reports: ['view', 'create'],
    Users: [],
    System: [],
  },
  manager: {
    Samples: ['view', 'create', 'edit'],
    Testing: ['view', 'create', 'edit'],
    Approvals: ['view', 'approve'],
    Equipment: ['view', 'create', 'edit'],
    Reports: ['view', 'create', 'approve'],
    Users: [],
    System: [],
  },
  admin: {
    Samples: ['view', 'create', 'edit', 'delete'],
    Testing: ['view', 'create', 'edit', 'delete'],
    Approvals: ['view', 'approve'],
    Equipment: ['view', 'create', 'edit', 'delete'],
    Reports: ['view', 'create', 'edit', 'approve'],
    Users: ['view', 'create', 'edit', 'delete'],
    System: ['view', 'create', 'edit', 'delete'],
  },
};

export default function RoleManagement() {
  const { hasPermission } = useRole();
  const [roles, setRoles] = useState<Role[]>([]);

  useEffect(() => {
    getRoles().then(setRoles);
  }, []);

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

  return (
    <div className="space-y-6">
      <PageHeader
        title="Role & Permission Management"
        description="Review role-based access control (RBAC) matrices across LIMS modules"
      />

      <div className="flex items-center gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
        <Info className="h-5 w-5 shrink-0 text-blue-600" />
        <span>
          Role permissions are configured by the system administrator and enforced by the Laravel backend API.
          Frontend role switching is for demonstration only.
        </span>
      </div>

      <Tabs defaultValue="analyst">
        <TabsList>
          <TabsTrigger value="analyst">Laboratory Analyst</TabsTrigger>
          <TabsTrigger value="supervisor">Laboratory Supervisor</TabsTrigger>
          <TabsTrigger value="manager">QA/QC Manager</TabsTrigger>
          <TabsTrigger value="admin">System Administrator</TabsTrigger>
        </TabsList>

        {(['analyst', 'supervisor', 'manager', 'admin'] as const).map((roleKey) => {
          const roleMeta = roles.find((r) => r.name === roleKey);
          const roleMatrix = MATRIX[roleKey];
          return (
            <TabsContent key={roleKey} value={roleKey} className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>{roleMeta?.displayName || roleKey.toUpperCase()}</CardTitle>
                  <CardDescription>
                    {roleMeta?.description || `Permission matrix for ${roleKey} role`}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Module</TableHead>
                        {ACTIONS.map((a) => (
                          <TableHead key={a} className="text-center capitalize">
                            {a}
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {MODULES.map((mod) => (
                        <TableRow key={mod}>
                          <TableCell className="font-medium">{mod}</TableCell>
                          {ACTIONS.map((action) => (
                            <TableCell key={action} className="text-center">
                              <div className="flex justify-center">
                                <Checkbox
                                  checked={roleMatrix[mod]?.includes(action) ?? false}
                                  disabled
                                />
                              </div>
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}
