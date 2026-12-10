<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Equipment\StoreEquipmentRequest;
use App\Http\Resources\EquipmentResource;
use App\Models\Equipment;
use App\Services\EquipmentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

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
            ->when($request->filled('search'), function ($q) use ($request) {
                $s = $request->string('search');
                $q->where(fn ($sub) => $sub->where('equipment_code', 'like', "%{$s}%")->orWhere('name', 'like', "%{$s}%"));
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

    public function update(Request $request, Equipment $equipment): JsonResponse
    {
        $this->authorize('update', $equipment);

        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:150'],
            'location' => ['sometimes', 'string', 'max:120'],
            'status' => ['sometimes', 'in:available,in_use,under_maintenance,out_of_service'],
            'calibration_status' => ['sometimes', 'in:valid,due_soon,overdue,under_calibration,out_of_tolerance'],
            'responsible_person_id' => ['nullable', 'integer', 'exists:users,id'],
            'notes' => ['nullable', 'string'],
        ]);

        $equipment->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Equipment updated.',
            'data' => new EquipmentResource($equipment->fresh(['category', 'responsiblePerson'])),
        ]);
    }

    public function usageHistory(Equipment $equipment): JsonResponse
    {
        $this->authorize('view', $equipment);

        $records = $equipment->usageRecords()->with(['user', 'sample'])->latest('used_at')->paginate(20);

        return response()->json([
            'success' => true,
            'message' => 'Equipment usage history retrieved.',
            'data' => $records->items(),
            'meta' => [
                'currentPage' => $records->currentPage(),
                'lastPage' => $records->lastPage(),
                'perPage' => $records->perPage(),
                'total' => $records->total(),
            ],
        ]);
    }
}
