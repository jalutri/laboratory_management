<?php

namespace App\Services;

use App\Models\LaboratoryReport;
use App\Models\ReportSample;
use App\Models\ReportVersion;
use App\Models\TestResult;
use App\Models\User;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class ReportService
{
    public function __construct(private AuditLogService $auditLogService)
    {
    }

    /**
     * Generate a laboratory report strictly from approved test results.
     */
    public function generateReport(array $data, User $actor): LaboratoryReport
    {
        return DB::transaction(function () use ($data, $actor) {
            $resultIds = $data['test_result_ids'];
            $results = TestResult::with(['sample.product', 'sample.materialType', 'sample.supplier', 'testParameter', 'testMethod', 'analyst', 'approvals.reviewer'])
                ->whereIn('id', $resultIds)
                ->get();

            if ($results->count() !== count($resultIds)) {
                throw ValidationException::withMessages([
                    'test_result_ids' => ['One or more test results were not found.'],
                ]);
            }

            $unapproved = $results->filter(fn (TestResult $r) => $r->status !== TestResult::STATUS_APPROVED);
            if ($unapproved->isNotEmpty()) {
                throw ValidationException::withMessages([
                    'test_result_ids' => ['Laboratory reports can only be generated from approved test results.'],
                ]);
            }

            $year = now()->format('Y');
            $seq = LaboratoryReport::whereYear('created_at', $year)->count() + 1;
            do {
                $reportCode = sprintf('RPT-%s-%04d', $year, $seq);
                $seq++;
            } while (LaboratoryReport::where('report_code', $reportCode)->exists());

            $report = LaboratoryReport::create([
                'report_code' => $reportCode,
                'title' => $data['title'],
                'status' => 'approved',
                'version' => 1,
                'created_by' => $actor->id,
                'approved_by' => $actor->id,
                'approved_at' => now(),
                'notes' => $data['notes'] ?? null,
            ]);

            foreach ($results as $result) {
                ReportSample::create([
                    'laboratory_report_id' => $report->id,
                    'sample_id' => $result->sample_id,
                    'test_result_id' => $result->id,
                ]);
            }

            $report->load(['reportSamples.sample.product', 'reportSamples.sample.materialType', 'reportSamples.sample.supplier', 'reportSamples.testResult.testParameter', 'reportSamples.testResult.testMethod', 'reportSamples.testResult.analyst', 'reportSamples.testResult.approvals.reviewer', 'creator', 'approver']);

            ReportVersion::create([
                'laboratory_report_id' => $report->id,
                'version' => 1,
                'title' => $report->title,
                'snapshot' => $report->toArray(),
                'created_by' => $actor->id,
                'created_at' => now(),
            ]);

            $this->auditLogService->record(
                $actor,
                'Reports',
                'generate_report',
                "Generated laboratory report {$report->report_code}.",
                $report,
                null,
                ['report_code' => $report->report_code, 'test_result_ids' => $resultIds]
            );

            return $report;
        });
    }

    public function generateAndStorePdf(LaboratoryReport $report): string
    {
        $report->loadMissing([
            'reportSamples.sample.product',
            'reportSamples.sample.materialType',
            'reportSamples.sample.supplier',
            'reportSamples.testResult.testParameter',
            'reportSamples.testResult.testMethod',
            'reportSamples.testResult.analyst',
            'reportSamples.testResult.approvals.reviewer',
            'creator',
            'approver',
        ]);

        $pdf = Pdf::loadView('reports.lab_report', ['report' => $report]);
        $relativePath = "reports/{$report->report_code}_v{$report->version}.pdf";
        Storage::disk('local')->put($relativePath, $pdf->output());

        $report->update(['pdf_path' => $relativePath]);
        ReportVersion::where('laboratory_report_id', $report->id)
            ->where('version', $report->version)
            ->update(['pdf_path' => $relativePath]);

        return $relativePath;
    }
}
