<?php

namespace App\Http\Requests\Equipment;

use Illuminate\Foundation\Http\FormRequest;

class StoreMaintenanceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'equipment_id' => ['required', 'integer', 'exists:equipment,id'],
            'maintenance_type' => ['required', 'in:preventive,corrective,emergency'],
            'description' => ['required', 'string'],
            'performed_by' => ['required', 'string', 'max:120'],
            'scheduled_date' => ['nullable', 'date'],
            'performed_at' => ['nullable', 'date'],
            'cost' => ['nullable', 'numeric', 'min:0'],
            'status' => ['required', 'in:scheduled,in_progress,completed'],
            'attachment' => ['nullable', 'file', 'mimes:pdf', 'max:5120'],
        ];
    }
}
