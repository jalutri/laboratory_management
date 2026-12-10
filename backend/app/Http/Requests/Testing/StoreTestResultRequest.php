<?php

namespace App\Http\Requests\Testing;

use Illuminate\Foundation\Http\FormRequest;

class StoreTestResultRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'test_request_parameter_id' => ['required', 'integer', 'exists:test_request_parameters,id'],
            'test_method_id' => ['nullable', 'integer', 'exists:test_methods,id'],
            'equipment_id' => ['nullable', 'integer', 'exists:equipment,id'],
            'parent_result_id' => ['nullable', 'integer', 'exists:test_results,id'],
            'numeric_value' => ['nullable', 'numeric'],
            'text_value' => ['nullable', 'string', 'max:120'],
            'unit' => ['nullable', 'string', 'max:30'],
            'tested_at' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
            'submit' => ['nullable', 'boolean'],
        ];
    }
}
