<?php

namespace App\Http\Requests\Equipment;

use Illuminate\Foundation\Http\FormRequest;

class StoreCalibrationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'equipment_id' => ['required', 'integer', 'exists:equipment,id'],
            'calibration_schedule_id' => ['nullable', 'integer', 'exists:calibration_schedules,id'],
            'calibration_date' => ['required', 'date'],
            'next_due_date' => ['required', 'date', 'after:calibration_date'],
            'performed_by' => ['required', 'string', 'max:120'],
            'certificate_number' => ['nullable', 'string', 'max:80'],
            'result' => ['required', 'in:pass,fail,conditional'],
            'notes' => ['nullable', 'string'],
            'attachment' => ['nullable', 'file', 'mimes:pdf', 'max:5120'],
        ];
    }
}
