<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id' => (string) $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'employeeCode' => $this->employee_code,
            'role' => $this->role?->name,
            'roleDisplayName' => $this->role?->display_name,
            'department' => $this->department,
            'isActive' => (bool) $this->is_active,
            'permissions' => $this->whenLoaded('role', function () {
                return $this->role?->permissions->pluck('name')->values() ?? [];
            }),
            'createdAt' => $this->created_at?->toIso8601String(),
        ];
    }
}
