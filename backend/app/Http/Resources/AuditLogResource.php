<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class AuditLogResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id' => (string) $this->id,
            'user' => $this->user_name,
            'userName' => $this->user_name,
            'userRole' => $this->user_role,
            'module' => $this->module,
            'action' => $this->action,
            'entity' => $this->auditable_type ? class_basename($this->auditable_type) : null,
            'recordId' => $this->auditable_id ? (string) $this->auditable_id : null,
            'description' => $this->description,
            'previousValue' => $this->previous_value,
            'newValue' => $this->new_value,
            'reason' => $this->reason,
            'ipAddress' => $this->ip_address,
            'timestamp' => $this->created_at?->toIso8601String(),
            'createdAt' => $this->created_at?->toIso8601String(),
        ];
    }
}
