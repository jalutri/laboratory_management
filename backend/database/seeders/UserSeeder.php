<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $roles = Role::pluck('id', 'name');

        $users = [
            [
                'name' => 'Sarah Johnson',
                'email' => 'sarah.j@bmi.co.id',
                'employee_code' => 'BMI-LAB-001',
                'department' => 'Microbiology & Chemistry Lab',
                'role_id' => $roles[Role::ANALYST],
                'is_active' => true,
            ],
            [
                'name' => 'Dr. Ahmad Hidayat',
                'email' => 'ahmad.h@bmi.co.id',
                'employee_code' => 'BMI-LAB-002',
                'department' => 'Laboratory Operations',
                'role_id' => $roles[Role::SUPERVISOR],
                'is_active' => true,
            ],
            [
                'name' => 'Ir. Dewi Susanto',
                'email' => 'dewi.s@bmi.co.id',
                'employee_code' => 'BMI-QA-001',
                'department' => 'QA/QC',
                'role_id' => $roles[Role::MANAGER],
                'is_active' => true,
            ],
            [
                'name' => 'Budi Pratama',
                'email' => 'budi.p@bmi.co.id',
                'employee_code' => 'BMI-IT-001',
                'department' => 'IT & System Administration',
                'role_id' => $roles[Role::ADMIN],
                'is_active' => true,
            ],
            [
                'name' => 'Rina Kusuma',
                'email' => 'rina.k@bmi.co.id',
                'employee_code' => 'BMI-MGT-001',
                'department' => 'Management',
                'role_id' => $roles[Role::VIEWER],
                'is_active' => true,
            ],
        ];

        foreach ($users as $userData) {
            User::updateOrCreate(
                ['email' => $userData['email']],
                array_merge($userData, ['password' => Hash::make('Password123!')])
            );
        }
    }
}
