<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AuditLogResource;
use App\Models\AuditLog;
use App\Models\Department;
use App\Models\Equipment;
use App\Models\EquipmentCategory;
use App\Models\MaterialType;
use App\Models\Product;
use App\Models\Role;
use App\Models\Sample;
use App\Models\Specification;
use App\Models\Supplier;
use App\Models\TestCategory;
use App\Models\TestMethod;
use App\Models\TestParameter;
use App\Models\TestRequestParameter;
use App\Models\TestResult;
use App\Models\Unit;
use App\Models\User;
use App\Notifications\LimsEventNotification;
use App\Services\AuditLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Notification;

class SystemController extends Controller
{
    public function dashboard(): JsonResponse
    {
        $totalSamples = Sample::count();
        $pendingTests = TestRequestParameter::whereIn('status', ['pending', 'in_progress'])->count();
        $pendingApprovalsCount = TestResult::whereIn('status', [
            TestResult::STATUS_PENDING_SUPERVISOR,
            TestResult::STATUS_PENDING_MANAGER,
        ])->count();
        $completedToday = TestResult::whereDate('updated_at', now()->toDateString())
            ->where('status', TestResult::STATUS_APPROVED)
            ->count();
        $equipmentDueCalibration = Equipment::whereIn('calibration_status', ['due_soon', 'overdue'])->count();
        $activeAnalysts = User::whereHas('role', fn ($q) => $q->where('name', Role::ANALYST))
            ->where('is_active', true)
            ->count();

        // Testing trends for the 12 months of the current year
        $months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        $trendBuckets = [];
        foreach ($months as $idx => $label) {
            $trendBuckets[$idx + 1] = [
                'name' => $label,
                'value' => 0,
                'microbiology' => 0,
                'chemical' => 0,
                'physical' => 0,
            ];
        }

        $yearResults = TestResult::with('testParameter.category')
            ->whereYear('created_at', now()->year)
            ->get(['id', 'test_parameter_id', 'tested_at', 'created_at']);

        foreach ($yearResults as $result) {
            $date = $result->tested_at ?? $result->created_at;
            if (! $date || $date->year !== now()->year) {
                continue;
            }
            $monthNum = $date->month;
            $catCode = strtolower($result->testParameter?->category?->code ?? '');
            $trendBuckets[$monthNum]['value']++;
            if (in_array($catCode, ['microbiology', 'chemical', 'physical'], true)) {
                $trendBuckets[$monthNum][$catCode]++;
            }
        }

        // Sample status distribution
        $statusLabels = [
            'registered' => 'Registered',
            'in_testing' => 'In Testing',
            'pending_review' => 'Pending Review',
            'approved' => 'Approved',
            'rejected' => 'Rejected',
            'retesting' => 'Retesting',
        ];
        $statusCounts = Sample::selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $statusDistribution = [];
        foreach ($statusCounts as $statusKey => $count) {
            $statusDistribution[] = [
                'name' => $statusLabels[$statusKey] ?? ucfirst(str_replace('_', ' ', (string) $statusKey)),
                'value' => (int) $count,
                'status' => $statusKey,
            ];
        }

        // Material type distribution
        $materialDistribution = MaterialType::withCount('samples')
            ->where('is_active', true)
            ->get()
            ->map(fn (MaterialType $mt) => [
                'name' => $mt->name,
                'value' => (int) $mt->samples_count,
                'materialType' => strtolower($mt->code),
            ])
            ->values();

        // Top 5 pending approvals
        $pendingApprovals = TestResult::with(['sample', 'testParameter'])
            ->whereIn('status', [
                TestResult::STATUS_PENDING_SUPERVISOR,
                TestResult::STATUS_PENDING_MANAGER,
            ])
            ->orderByDesc('tested_at')
            ->orderByDesc('id')
            ->limit(5)
            ->get()
            ->map(fn (TestResult $tr) => [
                'id' => (string) $tr->id,
                'testResultId' => (string) $tr->id,
                'sampleCode' => $tr->sample?->sample_code ?? '-',
                'testParameter' => $tr->testParameter?->name ?? '-',
                'result' => $tr->evaluation ?? 'pass',
                'status' => $tr->status === TestResult::STATUS_PENDING_SUPERVISOR
                    ? 'pending_supervisor'
                    : 'pending_manager',
                'submittedAt' => ($tr->tested_at ?? $tr->created_at)?->toIso8601String(),
            ])
            ->values();

        // Top 6 upcoming calibrations
        $upcomingCalibrations = Equipment::whereNotNull('next_calibration_date')
            ->orderBy('next_calibration_date')
            ->limit(6)
            ->get()
            ->map(fn (Equipment $eq) => [
                'id' => (string) $eq->id,
                'equipmentId' => (string) $eq->id,
                'equipmentName' => $eq->name,
                'nextDueDate' => $eq->next_calibration_date?->toDateString(),
                'status' => $eq->calibration_status ?? 'valid',
            ])
            ->values();

        return response()->json([
            'success' => true,
            'message' => 'Dashboard summary retrieved.',
            'data' => [
                'stats' => [
                    'totalSamples' => $totalSamples,
                    'pendingTests' => $pendingTests,
                    'pendingApprovals' => $pendingApprovalsCount,
                    'completedToday' => $completedToday,
                    'equipmentDueCalibration' => $equipmentDueCalibration,
                    'activeAnalysts' => $activeAnalysts,
                ],
                'testingTrends' => array_values($trendBuckets),
                'statusDistribution' => $statusDistribution,
                'materialDistribution' => $materialDistribution,
                'pendingApprovals' => $pendingApprovals,
                'upcomingCalibrations' => $upcomingCalibrations,
            ],
        ]);
    }

    public function notifications(Request $request): JsonResponse
    {
        $notifications = $request->user()->notifications()->latest()->paginate(20);
        $items = collect($notifications->items())
            ->map(fn ($notification) => $this->formatNotification($notification))
            ->values();

        return response()->json([
            'success' => true,
            'message' => 'Notifications retrieved.',
            'data' => $items,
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
            'data' => $this->formatNotification($notification),
        ]);
    }

    public function sendNotification(Request $request, AuditLogService $auditLogService): JsonResponse
    {
        Gate::authorize('send-notifications');

        $validated = $request->validate([
            'target_type' => ['required', 'in:all,roles,users'],
            'roles' => ['required_if:target_type,roles', 'array', 'min:1'],
            'roles.*' => ['string', 'exists:roles,name'],
            'user_ids' => ['required_if:target_type,users', 'array', 'min:1'],
            'user_ids.*' => ['integer', 'exists:users,id'],
            'title' => ['required', 'string', 'max:150'],
            'message' => ['required', 'string', 'max:2000'],
            'type' => ['required', 'in:info,warning,success,error'],
            'link' => ['nullable', 'string', 'max:255'],
        ]);

        $query = User::where('is_active', true);

        if ($validated['target_type'] === 'roles') {
            $query->whereHas('role', fn ($q) => $q->whereIn('name', $validated['roles']));
        } elseif ($validated['target_type'] === 'users') {
            $query->whereIn('id', $validated['user_ids']);
        }

        $recipients = $query->get();

        if ($recipients->isNotEmpty()) {
            Notification::send(
                $recipients,
                new LimsEventNotification(
                    $validated['type'],
                    $validated['title'],
                    $validated['message'],
                    $validated['link'] ?? null,
                    [
                        'sent_by' => $request->user()->id,
                        'target_type' => $validated['target_type'],
                    ]
                )
            );
        }

        $auditLogService->record(
            $request->user(),
            'Notifications',
            'send_notification',
            "Sent notification '{$validated['title']}' to {$recipients->count()} user(s).",
            null,
            null,
            [
                'target_type' => $validated['target_type'],
                'roles' => $validated['roles'] ?? [],
                'user_ids' => $validated['user_ids'] ?? [],
                'recipient_count' => $recipients->count(),
            ]
        );

        return response()->json([
            'success' => true,
            'message' => "Notification sent to {$recipients->count()} recipient(s).",
            'data' => [
                'recipientCount' => $recipients->count(),
            ],
        ], 201);
    }

    public function markAllNotificationsRead(Request $request): JsonResponse
    {
        $request->user()->unreadNotifications->markAsRead();

        return response()->json([
            'success' => true,
            'message' => 'All notifications marked as read.',
            'data' => null,
        ]);
    }

    private function formatNotification($notification): array
    {
        $payload = is_array($notification->data) ? $notification->data : [];
        $eventType = strtolower((string) ($payload['event_type'] ?? ''));

        $type = 'info';
        if (in_array($eventType, ['info', 'warning', 'success', 'error'], true)) {
            $type = $eventType;
        } elseif (str_contains($eventType, 'reject') || str_contains($eventType, 'fail') || str_contains($eventType, 'error')) {
            $type = 'error';
        } elseif (str_contains($eventType, 'overdue') || str_contains($eventType, 'due') || str_contains($eventType, 'return') || str_contains($eventType, 'retest')) {
            $type = 'warning';
        } elseif (str_contains($eventType, 'approve') || str_contains($eventType, 'verify') || str_contains($eventType, 'complete')) {
            $type = 'success';
        }

        return [
            'id' => (string) $notification->id,
            'title' => (string) ($payload['title'] ?? 'Notifikasi'),
            'message' => (string) ($payload['message'] ?? ''),
            'type' => $type,
            'isRead' => $notification->read_at !== null,
            'link' => $payload['link'] ?? null,
            'createdAt' => optional($notification->created_at)->toIso8601String(),
        ];
    }

    public function auditLogs(Request $request): JsonResponse
    {
        Gate::authorize('view-audit-logs');

        $module = trim((string) $request->input('module', ''));
        $search = trim((string) $request->input('search', ''));
        $perPage = $request->integer('perPage', $request->integer('per_page', 15));

        $logs = AuditLog::when($module !== '' && $module !== 'all', fn ($q) => $q->where('module', $module))
            ->when($request->filled('action'), fn ($q) => $q->where('action', $request->string('action')))
            ->when($request->filled('startDate'), fn ($q) => $q->whereDate('created_at', '>=', $request->date('startDate')))
            ->when($request->filled('endDate'), fn ($q) => $q->whereDate('created_at', '<=', $request->date('endDate')))
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('user_name', 'like', "%{$search}%")
                        ->orWhere('user_role', 'like', "%{$search}%")
                        ->orWhere('module', 'like', "%{$search}%")
                        ->orWhere('action', 'like', "%{$search}%")
                        ->orWhere('description', 'like', "%{$search}%")
                        ->orWhere('ip_address', 'like', "%{$search}%");
                });
            })
            ->latest('created_at')
            ->latest('id')
            ->paginate($perPage);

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

    public function showAuditLog(AuditLog $auditLog): JsonResponse
    {
        Gate::authorize('view-audit-logs');

        return response()->json([
            'success' => true,
            'message' => 'Audit log retrieved.',
            'data' => new AuditLogResource($auditLog),
        ]);
    }

    public function exportAuditLogs(Request $request)
    {
        Gate::authorize('view-audit-logs');

        $module = trim((string) $request->input('module', ''));
        $logs = AuditLog::when($module !== '' && $module !== 'all', fn ($q) => $q->where('module', $module))
            ->when($request->filled('startDate'), fn ($q) => $q->whereDate('created_at', '>=', $request->date('startDate')))
            ->when($request->filled('endDate'), fn ($q) => $q->whereDate('created_at', '<=', $request->date('endDate')))
            ->latest('created_at')
            ->latest('id')
            ->get();

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="audit-logs.csv"',
        ];

        return response()->streamDownload(function () use ($logs) {
            $handle = fopen('php://output', 'w');
            fputcsv($handle, ['ID', 'Timestamp', 'User', 'Role', 'Module', 'Action', 'Description', 'Reason', 'IP Address']);
            foreach ($logs as $log) {
                fputcsv($handle, [
                    $log->id,
                    optional($log->created_at)->toIso8601String(),
                    $log->user_name,
                    $log->user_role,
                    $log->module,
                    $log->action,
                    $log->description,
                    $log->reason,
                    $log->ip_address,
                ]);
            }
            fclose($handle);
        }, 'audit-logs.csv', $headers);
    }

    public function masterData(): JsonResponse
    {
        Gate::authorize('view-master-data');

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

    public function storeSpecificationVersion(Request $request, AuditLogService $auditLogService): JsonResponse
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

        $auditLogService->record(
            $request->user(),
            'System',
            'create_specification',
            "Created specification v{$spec->version} ({$spec->standard_label}).",
            $spec,
            null,
            $spec->only(['test_parameter_id', 'version', 'standard_label'])
        );

        return response()->json([
            'success' => true,
            'message' => "Specification v{$spec->version} created.",
            'data' => $spec,
        ], 201);
    }
}
