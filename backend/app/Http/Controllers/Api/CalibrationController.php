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
use App\Services\EquipmentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CalibrationController extends Controller
{
    public function __construct(private EquipmentService $equipmentService)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Equipment::class);

        $records = CalibrationRecord::with('equipment')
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

        $record = $this->equipmentService->recordCalibration($request->validated(), $request->user());

        return response()->json([
            'success' => true,
            'message' => 'Calibration record saved.',
            'data' => new CalibrationRecordResource($record),
        ], 201);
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

        $records = MaintenanceRecord::with('equipment')
            ->when($request->filled('equipment_id'), fn ($q) => $q->where('equipment_id', $request->integer('equipment_id')))
            ->latest('id')
            ->paginate($request->integer('per_page', 15));

        return response()->json([
            'success' => true,
            'message' => 'Maintenance records retrieved.',
            'data' => $records->items(),
        ]);
    }

    public function storeMaintenance(StoreMaintenanceRequest $request): JsonResponse
    {
        $this->authorize('create', Equipment::class);

        $record = $this->equipmentService->recordMaintenance($request->validated(), $request->user());

        return response()->json([
            'success' => true,
            'message' => 'Maintenance record saved.',
            'data' => $record,
        ], 201);
    }
}
