<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;

class AuditLogService
{
    public function record(
        ?User $user,
        string $module,
        string $action,
        string $description,
        ?object $auditable = null,
        ?array $previousValue = null,
        ?array $newValue = null,
        ?string $reason = null,
        ?string $ipAddress = null
    ): AuditLog {
        return AuditLog::create([
            'user_id' => $user?->id,
            'user_name' => $user?->name ?? 'System',
            'user_role' => $user?->role?->name ?? 'system',
            'module' => $module,
            'action' => $action,
            'auditable_type' => $auditable ? get_class($auditable) : null,
            'auditable_id' => $auditable?->id ?? null,
            'description' => $description,
            'previous_value' => $previousValue,
            'new_value' => $newValue,
            'reason' => $reason,
            'ip_address' => $ipAddress ?? request()?->ip(),
            'created_at' => now(),
        ]);
    }
}
