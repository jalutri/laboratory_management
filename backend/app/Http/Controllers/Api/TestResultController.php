<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Approvals\ApprovalActionRequest;
use App\Http\Requests\Approvals\ApprovalReturnRequest;
use App\Http\Requests\Testing\StoreTestResultRequest;
use App\Http\Requests\Testing\UpdateTestResultRequest;
use App\Http\Resources\TestResultResource;
use App\Models\TestResult;
use App\Services\ApprovalService;
use App\Services\TestingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TestResultController extends Controller
{
    public function __construct(
        private TestingService $testingService,
        private ApprovalService $approvalService
    ) {
    }

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', TestResult::class);

        $query = TestResult::with([
            'sample.product',
            'sample.materialType',
            'testParameter.category',
            'testMethod',
            'specification',
            'equipment',
            'analyst',
            'approvals.reviewer',
        ])
            ->when($request->filled('sample_id'), fn ($q) => $q->where('sample_id', $request->integer('sample_id')))
            ->when($request->filled('status'), function ($q) use ($request) {
                $status = (string) $request->string('status');
                $statusMap = [
                    'pending_supervisor' => [TestResult::STATUS_PENDING_SUPERVISOR],
                    'pending_manager' => [TestResult::STATUS_PENDING_MANAGER],
                    'returned' => [
                        TestResult::STATUS_RETURNED_BY_SUPERVISOR,
                        TestResult::STATUS_RETURNED_BY_MANAGER,
                    ],
                    'retest_requested' => [TestResult::STATUS_RETEST_REQUIRED],
                ];

                if (isset($statusMap[$status])) {
                    $q->whereIn('status', $statusMap[$status]);
                } else {
                    $q->where('status', $status);
                }
            })
            ->when($request->filled('category'), fn ($q) => $q->whereHas('testParameter.category', fn ($cq) => $cq->where('code', $request->string('category'))))
            ->when($request->filled('search'), function ($q) use ($request) {
                $s = $request->string('search');
                $q->where(function ($sub) use ($s) {
                    $sub->whereHas('sample', fn ($sq) => $sq->where('sample_code', 'like', "%{$s}%")
                        ->orWhereHas('product', fn ($pq) => $pq->where('name', 'like', "%{$s}%")))
                        ->orWhereHas('testParameter', fn ($tpq) => $tpq->where('name', 'like', "%{$s}%"))
                        ->orWhereHas('analyst', fn ($aq) => $aq->where('name', 'like', "%{$s}%"));
                });
            })
            ->latest('id');

        $paginated = $query->paginate($request->integer('per_page', 15));

        return response()->json([
            'success' => true,
            'message' => 'Test results retrieved.',
            'data' => TestResultResource::collection($paginated->items()),
            'meta' => [
                'currentPage' => $paginated->currentPage(),
                'lastPage' => $paginated->lastPage(),
                'perPage' => $paginated->perPage(),
                'total' => $paginated->total(),
            ],
        ]);
    }

    public function store(StoreTestResultRequest $request): JsonResponse
    {
        $this->authorize('create', TestResult::class);

        $result = $this->testingService->recordResult($request->validated(), $request->user());

        return response()->json([
            'success' => true,
            'message' => 'Test result recorded.',
            'data' => new TestResultResource($result),
        ], 201);
    }

    public function show(TestResult $testResult): JsonResponse
    {
        $this->authorize('view', $testResult);

        $testResult->load([
            'sample.product',
            'sample.materialType',
            'testParameter.category',
            'testMethod',
            'specification',
            'equipment',
            'analyst',
            'approvals.reviewer',
            'revisions',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Test result details retrieved.',
            'data' => new TestResultResource($testResult),
        ]);
    }

    public function update(UpdateTestResultRequest $request, TestResult $testResult): JsonResponse
    {
        $this->authorize('update', $testResult);

        $updated = $this->testingService->updateDraftResult($testResult, $request->validated(), $request->user());

        return response()->json([
            'success' => true,
            'message' => 'Test result updated and revision recorded.',
            'data' => new TestResultResource($updated),
        ]);
    }

    public function submit(ApprovalActionRequest $request, TestResult $testResult): JsonResponse
    {
        $this->authorize('submit', $testResult);

        $updated = $this->approvalService->submit($testResult, $request->user(), $request->validated('comment'));

        return response()->json([
            'success' => true,
            'message' => 'Test result submitted for supervisor review.',
            'data' => new TestResultResource($updated->load(['sample', 'testParameter.category', 'testMethod', 'analyst'])),
        ]);
    }

    public function verify(ApprovalActionRequest $request, TestResult $testResult): JsonResponse
    {
        $this->authorize('verify', $testResult);

        $updated = $this->approvalService->verify($testResult, $request->user(), $request->validated('comment'));

        return response()->json([
            'success' => true,
            'message' => 'Test result verified and forwarded to QA/QC Manager.',
            'data' => new TestResultResource($updated->load(['sample', 'testParameter.category', 'testMethod', 'analyst'])),
        ]);
    }

    public function returnResult(ApprovalReturnRequest $request, TestResult $testResult): JsonResponse
    {
        $this->authorize('returnResult', $testResult);

        $updated = $this->approvalService->returnResult($testResult, $request->user(), $request->validated('comment'));

        return response()->json([
            'success' => true,
            'message' => 'Test result returned with comments.',
            'data' => new TestResultResource($updated->load(['sample', 'testParameter.category', 'testMethod', 'analyst'])),
        ]);
    }

    public function approve(ApprovalActionRequest $request, TestResult $testResult): JsonResponse
    {
        $this->authorize('approve', $testResult);

        $updated = $this->approvalService->approve($testResult, $request->user(), $request->validated('comment'));

        return response()->json([
            'success' => true,
            'message' => 'Test result approved.',
            'data' => new TestResultResource($updated->load(['sample', 'testParameter.category', 'testMethod', 'analyst'])),
        ]);
    }

    public function requestRetest(ApprovalReturnRequest $request, TestResult $testResult): JsonResponse
    {
        $this->authorize('requestRetest', $testResult);

        $updated = $this->approvalService->requestRetest($testResult, $request->user(), $request->validated('comment'));

        return response()->json([
            'success' => true,
            'message' => 'Retest requested.',
            'data' => new TestResultResource($updated->load(['sample', 'testParameter.category', 'testMethod', 'analyst'])),
        ]);
    }
}
