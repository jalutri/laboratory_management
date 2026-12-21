<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Equipment\StoreEquipmentRequest;
use App\Http\Resources\EquipmentResource;
use App\Models\Equipment;
use App\Models\TestResult;
use App\Services\AuditLogService;
use App\Services\EquipmentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class EquipmentController extends Controller
{
    public function __construct(private EquipmentService $equipmentService)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Equipment::class);

        $query = Equipment::with(['category', 'responsiblePerson'])
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->string('status')))
            ->when($request->filled('calibration_status'), fn ($q) => $q->where('calibration_status', $request->string('calibration_status')))
            ->when($request->filled('equipment_category_id'), fn ($q) => $q->where('equipment_category_id', $request->integer('equipment_category_id')))
            ->when($request->filled('search'), function ($q) use ($request) {
                $s = $request->string('search');
                $q->where(fn ($sub) => $sub->where('equipment_code', 'like', "%{$s}%")
                    ->orWhere('name', 'like', "%{$s}%")
                    ->orWhere('manufacturer', 'like', "%{$s}%")
                    ->orWhere('location', 'like', "%{$s}%"));
            })
            ->latest('id');

        $paginated = $query->paginate($request->integer('per_page', 15));

        return response()->json([
            'success' => true,
            'message' => 'Equipment retrieved.',
            'data' => EquipmentResource::collection($paginated->items()),
            'meta' => [
                'currentPage' => $paginated->currentPage(),
                'lastPage' => $paginated->lastPage(),
                'perPage' => $paginated->perPage(),
                'total' => $paginated->total(),
            ],
        ]);
    }

    public function store(StoreEquipmentRequest $request): JsonResponse
    {
        $this->authorize('create', Equipment::class);

        $equipment = $this->equipmentService->registerEquipment($request->validated(), $request->user());

        return response()->json([
            'success' => true,
            'message' => 'Equipment registered.',
            'data' => new EquipmentResource($equipment),
        ], 201);
    }

    public function show(Equipment $equipment): JsonResponse
    {
        $this->authorize('view', $equipment);

        $equipment->load(['category', 'responsiblePerson', 'calibrationRecords', 'maintenanceRecords', 'usageRecords.user']);

        return response()->json([
            'success' => true,
            'message' => 'Equipment details retrieved.',
            'data' => new EquipmentResource($equipment),
        ]);
    }

    public function update(Request $request, Equipment $equipment, AuditLogService $auditLogService): JsonResponse
    {
        $this->authorize('update', $equipment);

        $validated = $request->validate([
            'equipment_category_id' => ['sometimes', 'integer', 'exists:equipment_categories,id'],
            'name' => ['sometimes', 'string', 'max:150'],
            'manufacturer' => ['sometimes', 'string', 'max:100'],
            'model' => ['sometimes', 'string', 'max:100'],
            'serial_number' => ['sometimes', 'string', 'max:100', Rule::unique('equipment', 'serial_number')->ignore($equipment->id)],
            'location' => ['sometimes', 'string', 'max:120'],
            'purchase_date' => ['sometimes', 'date'],
            'warranty_expiry' => ['nullable', 'date'],
            'status' => ['sometimes', 'in:available,in_use,under_maintenance,out_of_service'],
            'calibration_status' => ['sometimes', 'in:valid,due_soon,overdue,under_calibration,out_of_tolerance'],
            'responsible_person_id' => ['nullable', 'integer', 'exists:users,id'],
            'notes' => ['nullable', 'string'],
        ]);

        $previous = $equipment->only(array_keys($validated));
        $equipment->update($validated);
        $fresh = $equipment->fresh(['category', 'responsiblePerson']);

        $auditLogService->record(
            $request->user(),
            'Equipment',
            'update_equipment',
            "Updated equipment {$equipment->equipment_code} ({$equipment->name}).",
            $equipment,
            $previous,
            $fresh->only(array_keys($validated))
        );

        return response()->json([
            'success' => true,
            'message' => 'Equipment updated.',
            'data' => new EquipmentResource($fresh),
        ]);
    }

    public function destroy(Request $request, Equipment $equipment, AuditLogService $auditLogService): JsonResponse
    {
        $this->authorize('delete', $equipment);

        if (TestResult::where('equipment_id', $equipment->id)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot delete equipment that is referenced by existing test results.',
            ], 422);
        }

        $previous = $equipment->only(['equipment_code', 'name', 'serial_number', 'status']);
        $code = $equipment->equipment_code;
        $name = $equipment->name;
        $equipmentId = $equipment->id;
        $equipment->delete();

        $auditLogService->record(
            $request->user(),
            'Equipment',
            'delete_equipment',
            "Deleted equipment {$code} ({$name}) [ID {$equipmentId}].",
            null,
            $previous,
            null
        );

        return response()->json([
            'success' => true,
            'message' => 'Equipment deleted successfully.',
            'data' => null,
        ]);
    }

    public function usageHistory(Equipment $equipment): JsonResponse
    {
        $this->authorize('view', $equipment);

        $records = $equipment->usageRecords()->with(['user', 'sample'])->latest('used_at')->paginate(20);

        $items = collect($records->items())->map(fn ($u) => [
            'id' => (string) $u->id,
            'usedAt' => $u->used_at?->toIso8601String(),
            'analyst' => $u->user?->name ?? '—',
            'sampleId' => $u->sample_id ? (string) $u->sample_id : null,
            'sampleCode' => $u->sample?->sample_code ?? '—',
            'purpose' => $u->purpose,
        ])->values();

        return response()->json([
            'success' => true,
            'message' => 'Equipment usage history retrieved.',
            'data' => $items,
            'meta' => [
                'currentPage' => $records->currentPage(),
                'lastPage' => $records->lastPage(),
                'perPage' => $records->perPage(),
                'total' => $records->total(),
            ],
        ]);
    }
}
