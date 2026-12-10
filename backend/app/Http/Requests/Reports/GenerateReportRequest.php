<?php

namespace App\Http\Requests\Reports;

use Illuminate\Foundation\Http\FormRequest;

class GenerateReportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:200'],
            'test_result_ids' => ['required', 'array', 'min:1'],
            'test_result_ids.*' => ['integer', 'exists:test_results,id'],
            'notes' => ['nullable', 'string'],
        ];
    }
}
