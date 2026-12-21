<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Reports\GenerateReportRequest;
use App\Http\Resources\LaboratoryReportResource;
use App\Models\LaboratoryReport;
use App\Services\ReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ReportController extends Controller
{
    public function __construct(private ReportService $reportService)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', LaboratoryReport::class);

        $reports = LaboratoryReport::with([
            'creator',
            'reviewer',
            'approver',
            'reportSamples.sample.product',
            'reportSamples.sample.materialType',
            'reportSamples.testResult.testParameter',
            'reportSamples.testResult.testMethod',
        ])
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->string('status')))
            ->when($request->filled('search'), function ($q) use ($request) {
                $s = $request->string('search');
                $q->where(function ($sub) use ($s) {
                    $sub->where('report_code', 'like', "%{$s}%")
                        ->orWhere('title', 'like', "%{$s}%")
                        ->orWhereHas('reportSamples.sample', fn ($sq) => $sq->where('sample_code', 'like', "%{$s}%"));
                });
            })
            ->latest('id')
            ->paginate($request->integer('per_page', 15));

        return response()->json([
            'success' => true,
            'message' => 'Laboratory reports retrieved.',
            'data' => LaboratoryReportResource::collection($reports->items()),
            'meta' => [
                'currentPage' => $reports->currentPage(),
                'lastPage' => $reports->lastPage(),
                'perPage' => $reports->perPage(),
                'total' => $reports->total(),
            ],
        ]);
    }

    public function generate(GenerateReportRequest $request): JsonResponse
    {
        $this->authorize('create', LaboratoryReport::class);

        $report = $this->reportService->generateReport($request->validated(), $request->user());

        return response()->json([
            'success' => true,
            'message' => 'Laboratory report generated successfully.',
            'data' => new LaboratoryReportResource($report),
        ], 201);
    }

    public function show(LaboratoryReport $report): JsonResponse
    {
        $this->authorize('view', $report);

        $report->load([
            'creator',
            'reviewer',
            'approver',
            'versions',
            'reportSamples.sample.product',
            'reportSamples.sample.materialType',
            'reportSamples.testResult.testParameter',
            'reportSamples.testResult.testMethod',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Report details retrieved.',
            'data' => new LaboratoryReportResource($report),
        ]);
    }

    public function downloadPdf(LaboratoryReport $report)
    {
        $this->authorize('view', $report);

        $path = $report->pdf_path;
        if (! $path || ! Storage::disk('local')->exists($path)) {
            $path = $this->reportService->generateAndStorePdf($report);
        }

        return Storage::disk('local')->download($path, "{$report->report_code}.pdf");
    }
}
