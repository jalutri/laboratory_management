<?php

namespace App\Providers;

use App\Policies\EquipmentPolicy;
use App\Policies\LaboratoryReportPolicy;
use App\Policies\SamplePolicy;
use App\Policies\TestResultPolicy;

use App\Models\Equipment;
use App\Models\LaboratoryReport;
use App\Models\Sample;
use App\Models\TestResult;
use App\Models\User;
use Illuminate\Foundation\Support\Providers\AuthServiceProvider as ServiceProvider;
use Illuminate\Support\Facades\Gate;

class AuthServiceProvider extends ServiceProvider
{
    protected $policies = [
        Sample::class => SamplePolicy::class,
        TestResult::class => TestResultPolicy::class,
        Equipment::class => EquipmentPolicy::class,
        LaboratoryReport::class => LaboratoryReportPolicy::class,
    ];

    public function boot(): void
    {
        $this->registerPolicies();

        Gate::define('manage-users', fn (User $user) => $user->hasPermission('users.manage'));
        Gate::define('manage-roles', fn (User $user) => $user->hasPermission('roles.manage'));
        Gate::define('view-master-data', fn (User $user) => $user->hasPermission('master_data.view')
            || $user->hasPermission('samples.create')
            || $user->hasPermission('testing.create')
            || $user->hasPermission('equipment.manage'));
        Gate::define('manage-master-data', fn (User $user) => $user->hasPermission('master_data.manage'));
        Gate::define('view-audit-logs', fn (User $user) => $user->hasPermission('audit.view'));
        Gate::define('send-notifications', fn (User $user) => $user->hasPermission('notifications.send'));
    }
}
