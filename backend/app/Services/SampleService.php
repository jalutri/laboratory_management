<?php

namespace App\Services;

use App\Models\Sample;
use App\Models\TestParameter;
use App\Models\TestRequest;
use App\Models\TestRequestParameter;
use App\Models\Specification;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;

class SampleService
{
    public function __construct(
        private AuditLogService $auditLogService,
        private NotificationService $notificationService
    ) {
    }

    public function generateSampleCode(): string
    {
        $year = now()->format('Y');
        $count = Sample::whereYear('created_at', $year)->count() + 1;
        do {
            $code = sprintf('SMP-%s-%04d', $year, $count);
            $count++;
        } while (Sample::where('sample_code', $code)->exists());

        return $code;
    }

    public function createSample(array $data, User $actor, array $attachments = []): Sample
    {
        return DB::transaction(function () use ($data, $actor, $attachments) {
            $sample = Sample::create([
                'sample_code' => $this->generateSampleCode(),
                'product_id' => $data['product_id'],
                'material_type_id' => $data['material_type_id'],
                'supplier_id' => $data['supplier_id'],
                'batch_number' => $data['batch_number'],
                'production_date' => $data['production_date'] ?? null,
                'expiry_date' => $data['expiry_date'] ?? null,
                'received_date' => $data['received_date'],
                'received_time' => $data['received_time'] ?? null,
                'quantity' => $data['quantity'],
                'unit' => $data['unit'] ?? 'kg',
                'sample_condition' => $data['sample_condition'] ?? 'Good / Intact',
                'priority' => $data['priority'] ?? 'normal',
                'requested_test_categories' => $data['requested_test_categories'] ?? [],
                'status' => 'registered',
                'notes' => $data['notes'] ?? null,
                'registered_by' => $actor->id,
            ]);

            foreach ($attachments as $file) {
                if ($file instanceof UploadedFile) {
                    $path = $file->store("samples/{$sample->id}", 'local');
                    $sample->attachments()->create([
                        'file_name' => $file->getClientOriginalName(),
                        'file_path' => $path,
                        'mime_type' => $file->getClientMimeType() ?? 'application/octet-stream',
                        'file_size' => $file->getSize(),
                        'uploaded_by' => $actor->id,
                    ]);
                }
            }

            $this->auditLogService->record(
                $actor,
                'Samples',
                'create_sample',
                "Registered sample {$sample->sample_code}.",
                $sample,
                null,
                $sample->toArray()
            );

            return $sample->load(['product', 'materialType', 'supplier', 'registeredByUser', 'attachments']);
        });
    }

    public function updateSample(Sample $sample, array $data, User $actor): Sample
    {
        return DB::transaction(function () use ($sample, $data, $actor) {
            $previous = $sample->toArray();
            $sample->update($data);

            $this->auditLogService->record(
                $actor,
                'Samples',
                'update_sample',
                "Updated sample {$sample->sample_code}.",
                $sample,
                $previous,
                $sample->fresh()->toArray()
            );

            return $sample->fresh(['product', 'materialType', 'supplier', 'registeredByUser', 'attachments']);
        });
    }

    public function assignTesting(Sample $sample, array $data, User $actor): TestRequest
    {
        return DB::transaction(function () use ($sample, $data, $actor) {
            $year = now()->format('Y');
            $seq = TestRequest::whereYear('created_at', $year)->count() + 1;
            $requestCode = sprintf('REQ-%s-%04d', $year, $seq);
            while (TestRequest::where('request_code', $requestCode)->exists()) {
                $seq++;
                $requestCode = sprintf('REQ-%s-%04d', $year, $seq);
            }

            $testRequest = TestRequest::create([
                'request_code' => $requestCode,
                'sample_id' => $sample->id,
                'requested_by' => $actor->id,
                'assigned_to' => $data['assigned_to'] ?? null,
                'priority' => $data['priority'] ?? $sample->priority,
                'status' => 'pending',
                'due_date' => $data['due_date'] ?? null,
                'notes' => $data['notes'] ?? null,
            ]);

            foreach ($data['parameter_ids'] as $paramId) {
                $param = TestParameter::findOrFail($paramId);
                $spec = Specification::where('test_parameter_id', $param->id)
                    ->where('is_active', true)
                    ->orderByDesc('version')
                    ->first();

                TestRequestParameter::create([
                    'test_request_id' => $testRequest->id,
                    'test_parameter_id' => $param->id,
                    'specification_id' => $spec?->id,
                    'status' => 'pending',
                ]);
            }

            if ($sample->status === 'registered') {
                $sample->update(['status' => 'in_testing']);
            }

            if (! empty($data['assigned_to'])) {
                $assignee = User::find($data['assigned_to']);
                if ($assignee) {
                    $this->notificationService->notifyUser(
                        $assignee,
                        'testing_assigned',
                        'New Testing Assignment',
                        "You have been assigned test request {$testRequest->request_code} for sample {$sample->sample_code}.",
                        "/samples/{$sample->id}",
                        ['sample_id' => $sample->id, 'test_request_id' => $testRequest->id]
                    );
                }
            }

            $this->auditLogService->record(
                $actor,
                'Samples',
                'assign_testing',
                "Assigned test request {$testRequest->request_code} to sample {$sample->sample_code}.",
                $testRequest
            );

            return $testRequest->load(['sample', 'assignee', 'parameters.testParameter', 'parameters.specification']);
        });
    }
}
