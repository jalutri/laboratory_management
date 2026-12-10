<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AuditLogResource;
use App\Models\AuditLog;
use App\Models\Department;
use App\Models\EquipmentCategory;
use App\Models\MaterialType;
use App\Models\Product;
use App\Models\Specification;
use App\Models\Supplier;
use App\Models\TestCategory;
use App\Models\TestMethod;
use App\Models\TestParameter;
use App\Models\Unit;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class SystemController extends Controller
{
    public function notifications(Request $request): JsonResponse
    {
        $notifications = $request->user()->notifications()->latest()->paginate(20);

        return response()->json([
            'success' => true,
            'message' => 'Notifications retrieved.',
            'data' => $notifications->items(),
            'meta' => [
                'currentPage' => $notifications->currentPage(),
                'lastPage' => $notifications->lastPage(),
                'perPage' => $notifications->perPage(),
                'total' => $notifications->total(),
            ],
        ]);
    }

    public function markNotificationRead(Request $request, string $id): JsonResponse
    {
        $notification = $request->user()->notifications()->where('id', $id)->firstOrFail();
        $notification->markAsRead();

        return response()->json([
            'success' => true,
            'message' => 'Notification marked as read.',
            'data' => $notification,
        ]);
    }

    public function auditLogs(Request $request): JsonResponse
    {
        Gate::authorize('view-audit-logs');

        $logs = AuditLog::when($request->filled('module'), fn ($q) => $q->where('module', $request->string('module')))
            ->latest('created_at')
            ->paginate($request->integer('per_page', 20));

        return response()->json([
            'success' => true,
            'message' => 'Audit logs retrieved.',
            'data' => AuditLogResource::collection($logs->items()),
            'meta' => [
                'currentPage' => $logs->currentPage(),
                'lastPage' => $logs->lastPage(),
                'perPage' => $logs->perPage(),
                'total' => $logs->total(),
            ],
        ]);
    }

    public function masterData(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Master data retrieved.',
            'data' => [
                'materialTypes' => MaterialType::where('is_active', true)->get(),
                'products' => Product::with('materialType')->where('is_active', true)->get(),
                'suppliers' => Supplier::where('is_active', true)->get(),
                'testCategories' => TestCategory::where('is_active', true)->get(),
                'testMethods' => TestMethod::where('is_active', true)->get(),
                'testParameters' => TestParameter::with(['category', 'method'])->where('is_active', true)->get(),
                'specifications' => Specification::with(['parameter', 'materialType', 'product'])->orderByDesc('version')->get(),
                'equipmentCategories' => EquipmentCategory::where('is_active', true)->get(),
                'departments' => Department::where('is_active', true)->get(),
                'units' => Unit::where('is_active', true)->get(),
            ],
        ]);
    }

    public function storeSpecificationVersion(Request $request): JsonResponse
    {
        Gate::authorize('manage-master-data');

        $validated = $request->validate([
            'test_parameter_id' => ['required', 'integer', 'exists:test_parameters,id'],
            'material_type_id' => ['nullable', 'integer', 'exists:material_types,id'],
            'product_id' => ['nullable', 'integer', 'exists:products,id'],
            'min_value' => ['nullable', 'numeric'],
            'max_value' => ['nullable', 'numeric'],
            'expected_text' => ['nullable', 'string', 'max:100'],
            'standard_label' => ['required', 'string', 'max:150'],
            'effective_from' => ['required', 'date'],
            'effective_to' => ['nullable', 'date', 'after_or_equal:effective_from'],
            'source_reference' => ['required', 'string', 'max:150'],
        ]);

        $latestVersion = Specification::where('test_parameter_id', $validated['test_parameter_id'])
            ->where('material_type_id', $validated['material_type_id'] ?? null)
            ->where('product_id', $validated['product_id'] ?? null)
            ->max('version') ?? 0;

        $spec = Specification::create(array_merge($validated, [
            'version' => $latestVersion + 1,
            'is_active' => true,
        ]));

        return response()->json([
            'success' => true,
            'message' => "Specification v{$spec->version} created.",
            'data' => $spec,
        ], 201);
    }
}
