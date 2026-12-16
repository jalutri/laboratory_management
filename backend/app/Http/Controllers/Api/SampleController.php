<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Samples\AssignTestingRequest;
use App\Http\Requests\Samples\StoreSampleRequest;
use App\Http\Requests\Samples\UpdateSampleRequest;
use App\Http\Resources\SampleResource;
use App\Http\Resources\TestRequestResource;
use App\Models\Sample;
use App\Services\SampleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SampleController extends Controller
{
    public function __construct(private SampleService $sampleService)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Sample::class);

        $query = Sample::with(['product', 'materialType', 'supplier', 'registeredByUser'])
            ->when($request->filled('search'), function ($q) use ($request) {
                $s = $request->string('search');
                $q->where(function ($sub) use ($s) {
                    $sub->where('sample_code', 'like', "%{$s}%")
                        ->orWhere('batch_number', 'like', "%{$s}%")
                        ->orWhereHas('product', fn ($pq) => $pq->where('name', 'like', "%{$s}%"))
                        ->orWhereHas('supplier', fn ($sq) => $sq->where('name', 'like', "%{$s}%"));
                });
            })
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->string('status')))
            ->when($request->filled('priority'), fn ($q) => $q->where('priority', $request->string('priority')))
            ->when($request->filled('material_type_id'), fn ($q) => $q->where('material_type_id', $request->integer('material_type_id')))
            ->latest('id');

        $paginated = $query->paginate($request->integer('per_page', 15));

        return response()->json([
            'success' => true,
            'message' => 'Samples retrieved successfully.',
            'data' => SampleResource::collection($paginated->items()),
            'meta' => [
                'currentPage' => $paginated->currentPage(),
                'lastPage' => $paginated->lastPage(),
                'perPage' => $paginated->perPage(),
                'total' => $paginated->total(),
            ],
        ]);
    }

    public function store(StoreSampleRequest $request): JsonResponse
    {
        $this->authorize('create', Sample::class);

        $sample = $this->sampleService->createSample(
            $request->validated(),
            $request->user(),
            $request->file('attachments', [])
        );

        return response()->json([
            'success' => true,
            'message' => 'Sample registered successfully.',
            'data' => new SampleResource($sample),
        ], 201);
    }

    public function show(Sample $sample): JsonResponse
    {
        $this->authorize('view', $sample);

        $sample->load(['product', 'materialType', 'supplier', 'registeredByUser', 'attachments', 'testRequests.parameters.testParameter']);

        return response()->json([
            'success' => true,
            'message' => 'Sample details retrieved.',
            'data' => new SampleResource($sample),
        ]);
    }

    public function update(UpdateSampleRequest $request, Sample $sample): JsonResponse
    {
        $this->authorize('update', $sample);

        $updated = $this->sampleService->updateSample($sample, $request->validated(), $request->user());

        return response()->json([
            'success' => true,
            'message' => 'Sample updated successfully.',
            'data' => new SampleResource($updated),
        ]);
    }

    public function assignTesting(AssignTestingRequest $request, Sample $sample): JsonResponse
    {
        $this->authorize('update', $sample);

        $testRequest = $this->sampleService->assignTesting($sample, $request->validated(), $request->user());

        return response()->json([
            'success' => true,
            'message' => 'Testing assigned to sample successfully.',
            'data' => new TestRequestResource($testRequest),
        ], 201);
    }
}
