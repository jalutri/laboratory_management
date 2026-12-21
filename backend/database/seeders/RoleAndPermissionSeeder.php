<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;

class RoleAndPermissionSeeder extends Seeder
{
    public function run(): void
    {
        $permissions = [
            ['name' => 'samples.view', 'display_name' => 'View Samples', 'module' => 'Samples'],
            ['name' => 'samples.create', 'display_name' => 'Register Samples', 'module' => 'Samples'],
            ['name' => 'samples.edit', 'display_name' => 'Edit Samples', 'module' => 'Samples'],
            ['name' => 'samples.delete', 'display_name' => 'Delete Samples', 'module' => 'Samples'],

            ['name' => 'testing.view', 'display_name' => 'View Test Results', 'module' => 'Testing'],
            ['name' => 'testing.create', 'display_name' => 'Enter Test Results', 'module' => 'Testing'],
            ['name' => 'testing.edit', 'display_name' => 'Edit Test Results', 'module' => 'Testing'],
            ['name' => 'testing.verify', 'display_name' => 'Verify Test Results', 'module' => 'Testing'],

            ['name' => 'approvals.view', 'display_name' => 'View Approval Queue', 'module' => 'Approvals'],
            ['name' => 'approvals.verify', 'display_name' => 'Verify Submitted Results', 'module' => 'Approvals'],
            ['name' => 'approvals.approve', 'display_name' => 'Approve / Reject / Request Retest', 'module' => 'Approvals'],

            ['name' => 'equipment.view', 'display_name' => 'View Equipment', 'module' => 'Equipment'],
            ['name' => 'equipment.manage', 'display_name' => 'Manage Equipment & Calibration', 'module' => 'Equipment'],
            ['name' => 'equipment.delete', 'display_name' => 'Delete Equipment', 'module' => 'Equipment'],

            ['name' => 'reports.view', 'display_name' => 'View Reports', 'module' => 'Reports'],
            ['name' => 'reports.create', 'display_name' => 'Generate Reports', 'module' => 'Reports'],
            ['name' => 'reports.approve', 'display_name' => 'Approve Reports', 'module' => 'Reports'],

            ['name' => 'users.view', 'display_name' => 'View Users', 'module' => 'Users'],
            ['name' => 'users.manage', 'display_name' => 'Manage Users', 'module' => 'Users'],
            ['name' => 'roles.manage', 'display_name' => 'Manage Roles & Permissions', 'module' => 'System'],
            ['name' => 'master_data.view', 'display_name' => 'View Master Data', 'module' => 'System'],
            ['name' => 'master_data.manage', 'display_name' => 'Manage Master Data', 'module' => 'System'],
            ['name' => 'audit.view', 'display_name' => 'View Audit Logs', 'module' => 'System'],
            ['name' => 'notifications.send', 'display_name' => 'Send Notifications', 'module' => 'System'],
        ];

        $permissionMap = [];
        foreach ($permissions as $perm) {
            $model = Permission::updateOrCreate(['name' => $perm['name']], $perm);
            $permissionMap[$perm['name']] = $model->id;
        }

        $roles = [
            Role::ANALYST => [
                'display_name' => 'Laboratory Analyst',
                'description' => 'Registers samples, executes laboratory tests, and submits test results.',
                'permissions' => [
                    'samples.view', 'samples.create', 'samples.edit', 'samples.delete',
                    'testing.view', 'testing.create', 'testing.edit',
                    'equipment.view',
                    'reports.view',
                ],
            ],
            Role::SUPERVISOR => [
                'display_name' => 'Laboratory Supervisor',
                'description' => 'Verifies or returns submitted test results and manages laboratory equipment.',
                'permissions' => [
                    'samples.view',
                    'testing.view', 'testing.verify',
                    'approvals.view', 'approvals.verify',
                    'equipment.view', 'equipment.manage', 'equipment.delete',
                    'reports.view',
                    'master_data.view',
                    'audit.view',
                ],
            ],
            Role::MANAGER => [
                'display_name' => 'QA/QC Manager',
                'description' => 'Provides final approval, rejection, or retest requests and approves laboratory reports.',
                'permissions' => [
                    'samples.view',
                    'testing.view',
                    'approvals.view', 'approvals.approve',
                    'equipment.view',
                    'reports.view', 'reports.create', 'reports.approve',
                    'master_data.view',
                    'audit.view',
                ],
            ],
            Role::ADMIN => [
                'display_name' => 'System Administrator',
                'description' => 'Manages users, roles, master data, and system configuration without test approval authority.',
                'permissions' => [
                    'samples.view',
                    'equipment.view', 'equipment.manage', 'equipment.delete',
                    'reports.view',
                    'users.view', 'users.manage',
                    'roles.manage', 'master_data.view', 'master_data.manage', 'audit.view',
                    'notifications.send',
                ],
            ],
            Role::VIEWER => [
                'display_name' => 'Viewer',
                'description' => 'Read-only laboratory visibility across samples, equipment, and reports.',
                'permissions' => [
                    'samples.view',
                    'equipment.view',
                    'reports.view',
                ],
            ],
        ];

        foreach ($roles as $roleName => $config) {
            $role = Role::updateOrCreate(
                ['name' => $roleName],
                [
                    'display_name' => $config['display_name'],
                    'description' => $config['description'],
                ]
            );

            $permIds = array_map(fn (string $name) => $permissionMap[$name], $config['permissions']);
            $role->permissions()->sync($permIds);
        }
    }
}
