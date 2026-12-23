<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Equipment\StoreCalibrationRequest;
use App\Http\Requests\Equipment\StoreMaintenanceRequest;
use App\Http\Resources\CalibrationRecordResource;
use App\Models\CalibrationRecord;
use App\Models\CalibrationSchedule;
use App\Models\Equipment;
use App\Models\MaintenanceRecord;
use App\Services\AuditLogService;
use App\Services\EquipmentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CalibrationController extends Controller
{
    public function __construct(private EquipmentService $equipmentService)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Equipment::class);

        $records = CalibrationRecord::with(['equipment', 'attachments'])
            ->when($request->filled('equipment_id'), fn ($q) => $q->where('equipment_id', $request->integer('equipment_id')))
            ->latest('calibration_date')
            ->paginate($request->integer('per_page', 15));

        return response()->json([
            'success' => true,
            'message' => 'Calibration records retrieved.',
            'data' => CalibrationRecordResource::collection($records->items()),
            'meta' => [
                'currentPage' => $records->currentPage(),
                'lastPage' => $records->lastPage(),
                'perPage' => $records->perPage(),
                'total' => $records->total(),
            ],
        ]);
    }

    public function store(StoreCalibrationRequest $request): JsonResponse
    {
        $this->authorize('create', Equipment::class);

        $record = $this->equipmentService->recordCalibration(
            $request->validated(),
            $request->user(),
            $request->file('attachment')
        );

        return response()->json([
            'success' => true,
            'message' => 'Calibration record saved.',
            'data' => new CalibrationRecordResource($record),
        ], 201);
    }

    public function update(Request $request, CalibrationRecord $calibration, AuditLogService $auditLogService): JsonResponse
    {
        $this->authorize('update', $calibration->equipment);

        $validated = $request->validate([
            'equipment_id' => ['sometimes', 'integer', 'exists:equipment,id'],
            'calibration_date' => ['sometimes', 'date'],
            'next_due_date' => ['sometimes', 'date'],
            'performed_by' => ['sometimes', 'string', 'max:120'],
            'certificate_number' => ['nullable', 'string', 'max:80'],
            'result' => ['sometimes', 'in:pass,fail,conditional'],
            'notes' => ['nullable', 'string'],
            'attachment' => ['nullable', 'file', 'mimes:pdf', 'max:5120'],
        ]);

        $previous = $calibration->only(['equipment_id', 'calibration_date', 'next_due_date', 'performed_by', 'result']);
        $updated = $this->equipmentService->updateCalibration(
            $calibration,
            $validated,
            $request->user(),
            $request->file('attachment')
        );

        $auditLogService->record(
            $request->user(),
            'Equipment',
            'update_calibration',
            "Updated calibration record #{$calibration->id}.",
            $updated,
            $previous,
            $updated->only(['equipment_id', 'calibration_date', 'next_due_date', 'performed_by', 'result'])
        );

        return response()->json([
            'success' => true,
            'message' => 'Calibration record updated.',
            'data' => new CalibrationRecordResource($updated),
        ]);
    }

    public function destroy(Request $request, CalibrationRecord $calibration, AuditLogService $auditLogService): JsonResponse
    {
        $this->authorize('delete', $calibration->equipment);

        $previous = $calibration->only(['equipment_id', 'calibration_date', 'next_due_date', 'result']);
        $calibrationId = $calibration->id;
        $this->equipmentService->deleteCalibration($calibration, $request->user());

        $auditLogService->record(
            $request->user(),
            'Equipment',
            'delete_calibration',
            "Deleted calibration record #{$calibrationId}.",
            null,
            $previous,
            null
        );

        return response()->json([
            'success' => true,
            'message' => 'Calibration record deleted.',
            'data' => null,
        ]);
    }

    public function downloadAttachment(CalibrationRecord $calibration): StreamedResponse|JsonResponse
    {
        $this->authorize('view', $calibration->equipment);

        $att = $calibration->attachments()->latest('id')->first();
        if (! $att || ! Storage::disk('local')->exists($att->file_path)) {
            return response()->json(['success' => false, 'message' => 'PDF attachment not found.'], 404);
        }

        return Storage::disk('local')->response($att->file_path, $att->file_name, [
            'Content-Type' => 'application/pdf',
        ]);
    }

    public function schedules(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Equipment::class);

        $schedules = CalibrationSchedule::with(['equipment', 'assignee'])
            ->orderBy('next_due_date')
            ->paginate($request->integer('per_page', 15));

        return response()->json([
            'success' => true,
            'message' => 'Calibration schedules retrieved.',
            'data' => $schedules->items(),
        ]);
    }

    public function maintenanceIndex(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Equipment::class);

        $records = MaintenanceRecord::with(['equipment', 'attachments'])
            ->when($request->filled('equipment_id'), fn ($q) => $q->where('equipment_id', $request->integer('equipment_id')))
            ->latest('id')
            ->paginate($request->integer('per_page', 15));

        $items = collect($records->items())->map(fn (MaintenanceRecord $m) => $this->formatMaintenance($m))->values();

        return response()->json([
            'success' => true,
            'message' => 'Maintenance records retrieved.',
            'data' => $items,
            'meta' => [
                'currentPage' => $records->currentPage(),
                'lastPage' => $records->lastPage(),
                'perPage' => $records->perPage(),
                'total' => $records->total(),
            ],
        ]);
    }

    public function storeMaintenance(StoreMaintenanceRequest $request): JsonResponse
    {
        $this->authorize('create', Equipment::class);

        $record = $this->equipmentService->recordMaintenance(
            $request->validated(),
            $request->user(),
            $request->file('attachment')
        );

        return response()->json([
            'success' => true,
            'message' => 'Maintenance record saved.',
            'data' => $this->formatMaintenance($record),
        ], 201);
    }

    public function updateMaintenance(Request $request, MaintenanceRecord $maintenance): JsonResponse
    {
        $this->authorize('update', $maintenance->equipment);

        $validated = $request->validate([
            'equipment_id' => ['sometimes', 'integer', 'exists:equipment,id'],
            'maintenance_type' => ['sometimes', 'in:preventive,corrective,emergency'],
            'description' => ['sometimes', 'string'],
            'performed_by' => ['sometimes', 'string', 'max:120'],
            'scheduled_date' => ['nullable', 'date'],
            'performed_at' => ['nullable', 'date'],
            'cost' => ['nullable', 'numeric', 'min:0'],
            'status' => ['sometimes', 'in:scheduled,in_progress,completed'],
            'attachment' => ['nullable', 'file', 'mimes:pdf', 'max:5120'],
        ]);

        $updated = $this->equipmentService->updateMaintenance(
            $maintenance,
            $validated,
            $request->user(),
            $request->file('attachment')
        );

        return response()->json([
            'success' => true,
            'message' => 'Maintenance record updated.',
            'data' => $this->formatMaintenance($updated),
        ]);
    }

    public function destroyMaintenance(Request $request, MaintenanceRecord $maintenance): JsonResponse
    {
        $this->authorize('delete', $maintenance->equipment);

        $this->equipmentService->deleteMaintenance($maintenance, $request->user());

        return response()->json([
            'success' => true,
            'message' => 'Maintenance record deleted.',
            'data' => null,
        ]);
    }

    public function downloadMaintenanceAttachment(MaintenanceRecord $maintenance): StreamedResponse|JsonResponse
    {
        $this->authorize('view', $maintenance->equipment);

        $att = $maintenance->attachments()->latest('id')->first();
        if (! $att || ! Storage::disk('local')->exists($att->file_path)) {
            return response()->json(['success' => false, 'message' => 'PDF attachment not found.'], 404);
        }

        return Storage::disk('local')->response($att->file_path, $att->file_name, [
            'Content-Type' => 'application/pdf',
        ]);
    }

    private function formatMaintenance(MaintenanceRecord $m): array
    {
        $att = $m->attachments->sortByDesc('id')->first();

        return [
            'id' => (string) $m->id,
            'equipmentId' => (string) $m->equipment_id,
            'equipmentCode' => $m->equipment?->equipment_code,
            'equipmentName' => $m->equipment?->name ?? '—',
            'maintenanceType' => $m->maintenance_type,
            'description' => $m->description,
            'performedBy' => $m->performed_by,
            'scheduledDate' => $m->scheduled_date?->toDateString(),
            'performedAt' => ($m->performed_at ?? $m->scheduled_date ?? $m->created_at)?->toDateString(),
            'cost' => $m->cost !== null ? (float) $m->cost : null,
            'status' => $m->status,
            'attachment' => $att ? [
                'id' => (string) $att->id,
                'fileName' => $att->file_name,
                'mimeType' => $att->mime_type,
                'fileSize' => $att->file_size,
            ] : null,
        ];
    }
}
