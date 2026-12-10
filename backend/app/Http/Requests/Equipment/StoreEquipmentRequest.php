<?php

namespace App\Http\Requests\Equipment;

use Illuminate\Foundation\Http\FormRequest;

class StoreEquipmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'equipment_code' => ['nullable', 'string', 'max:40', 'unique:equipment,equipment_code'],
            'equipment_category_id' => ['required', 'integer', 'exists:equipment_categories,id'],
            'name' => ['required', 'string', 'max:150'],
            'manufacturer' => ['required', 'string', 'max:100'],
            'model' => ['required', 'string', 'max:100'],
            'serial_number' => ['required', 'string', 'max:100', 'unique:equipment,serial_number'],
            'location' => ['required', 'string', 'max:120'],
            'responsible_person_id' => ['nullable', 'integer', 'exists:users,id'],
            'purchase_date' => ['required', 'date'],
            'warranty_expiry' => ['nullable', 'date'],
            'status' => ['nullable', 'in:available,in_use,under_maintenance,out_of_service'],
            'calibration_status' => ['nullable', 'in:valid,due_soon,overdue,under_calibration,out_of_tolerance'],
            'last_calibration_date' => ['nullable', 'date'],
            'next_calibration_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
        ];
    }
}
