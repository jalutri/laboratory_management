<?php

namespace App\Policies;

use App\Models\LaboratoryReport;
use App\Models\Role;
use App\Models\User;

class LaboratoryReportPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('reports.view');
    }

    public function view(User $user, LaboratoryReport $report): bool
    {
        return $user->hasPermission('reports.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('reports.create');
    }

    public function approve(User $user, LaboratoryReport $report): bool
    {
        return $user->hasRole(Role::MANAGER)
            && $user->hasPermission('reports.approve')
            && $report->status === 'pending_review';
    }
}
