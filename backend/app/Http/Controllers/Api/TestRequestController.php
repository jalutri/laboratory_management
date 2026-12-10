<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\TestRequestResource;
use App\Models\Sample;
use App\Models\TestRequest;
use App\Services\SampleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TestRequestController extends Controller
{
    public function __construct(private SampleService $sampleService)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Sample::class);

        $query = TestRequest::with(['sample', 'assignee', 'parameters.testParameter'])
            ->when($request->filled('sample_id'), fn ($q) => $q->where('sample_id', $request->integer('sample_id')))
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->string('status')))
            ->latest('id');

        $paginated = $query->paginate($request->integer('per_page', 15));

        return response()->json([
            'success' => true,
            'message' => 'Test requests retrieved.',
            'data' => TestRequestResource::collection($paginated->items()),
            'meta' => [
                'currentPage' => $paginated->currentPage(),
                'lastPage' => $paginated->lastPage(),
                'perPage' => $paginated->perPage(),
                'total' => $paginated->total(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'sample_id' => ['required', 'integer', 'exists:samples,id'],
            'assigned_to' => ['nullable', 'integer', 'exists:users,id'],
            'priority' => ['nullable', 'in:low,normal,high,urgent'],
            'due_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
            'parameter_ids' => ['required', 'array', 'min:1'],
            'parameter_ids.*' => ['integer', 'exists:test_parameters,id'],
        ]);

        $sample = Sample::findOrFail($validated['sample_id']);
        $this->authorize('update', $sample);

        $testRequest = $this->sampleService->assignTesting($sample, $validated, $request->user());

        return response()->json([
            'success' => true,
            'message' => 'Test request created.',
            'data' => new TestRequestResource($testRequest),
        ], 201);
    }
}
