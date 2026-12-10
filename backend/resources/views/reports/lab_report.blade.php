<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>{{ $report->report_code }}</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 11px; color: #1e293b; }
        .header { border-bottom: 2px solid #1a2847; padding-bottom: 10px; margin-bottom: 16px; }
        .company { font-size: 16px; font-weight: bold; color: #1a2847; }
        .subtitle { font-size: 11px; color: #0d9488; margin-top: 2px; }
        .meta { width: 100%; margin-bottom: 14px; border-collapse: collapse; }
        .meta td { padding: 4px 6px; vertical-align: top; }
        .results { width: 100%; border-collapse: collapse; margin-top: 10px; }
        .results th { background-color: #1a2847; color: #ffffff; padding: 6px; text-align: left; font-size: 10px; }
        .results td { border: 1px solid #cbd5e1; padding: 6px; font-size: 10px; }
        .signatures { width: 100%; margin-top: 32px; border-collapse: collapse; }
        .signatures td { width: 33%; text-align: center; padding-top: 36px; border-top: 1px solid #94a3b8; }
        .footer { margin-top: 24px; font-size: 9px; color: #64748b; text-align: center; }
    </style>
</head>
<body>
    <div class="header">
        <div class="company">PT BUMI MENARA INTERNUSA</div>
        <div class="subtitle">QA/QC Laboratory Analysis Report (Certificate of Analysis)</div>
    </div>

    <table class="meta">
        <tr>
            <td><strong>Report Number:</strong> {{ $report->report_code }}</td>
            <td><strong>Status:</strong> {{ strtoupper($report->status) }} (v{{ $report->version }})</td>
        </tr>
        <tr>
            <td><strong>Report Title:</strong> {{ $report->title }}</td>
            <td><strong>Approval Date:</strong> {{ optional($report->approved_at)->format('d M Y H:i') ?? '-' }}</td>
        </tr>
        @php
            $firstSample = $report->reportSamples->first()?->sample;
        @endphp
        @if($firstSample)
        <tr>
            <td><strong>Sample ID:</strong> {{ $firstSample->sample_code }}</td>
            <td><strong>Product:</strong> {{ $firstSample->product?->name }} ({{ $firstSample->materialType?->name }})</td>
        </tr>
        <tr>
            <td><strong>Batch Number:</strong> {{ $firstSample->batch_number }}</td>
            <td><strong>Received Date:</strong> {{ optional($firstSample->received_date)->format('d M Y') }}</td>
        </tr>
        @endif
    </table>

    <table class="results">
        <thead>
            <tr>
                <th>Sample ID</th>
                <th>Test Parameter</th>
                <th>Method</th>
                <th>Result</th>
                <th>Unit</th>
                <th>Specification</th>
                <th>Status</th>
                <th>Tested By</th>
                <th>Verified By</th>
            </tr>
        </thead>
        <tbody>
            @foreach($report->reportSamples as $rs)
                @php
                    $tr = $rs->testResult;
                    $verifier = $tr->approvals->firstWhere('stage', 'supervisor_verification')?->reviewer?->name ?? '-';
                    $value = $tr->numeric_value !== null ? rtrim(rtrim((string)$tr->numeric_value, '0'), '.') : ($tr->text_value ?? '-');
                @endphp
                <tr>
                    <td>{{ $rs->sample?->sample_code }}</td>
                    <td>{{ $tr->testParameter?->name }}</td>
                    <td>{{ $tr->testMethod?->standard_reference ?? $tr->testMethod?->name }}</td>
                    <td>{{ $value }}</td>
                    <td>{{ $tr->unit }}</td>
                    <td>{{ $tr->specification_snapshot['standard_label'] ?? '-' }}</td>
                    <td>{{ strtoupper($tr->evaluation) }}</td>
                    <td>{{ $tr->analyst?->name ?? '-' }}</td>
                    <td>{{ $verifier }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>

    <table class="signatures">
        <tr>
            <td>Prepared By<br><strong>{{ $report->creator?->name ?? '-' }}</strong></td>
            <td>Reviewed By<br><strong>{{ $report->reviewer?->name ?? '-' }}</strong></td>
            <td>Approved By<br><strong>{{ $report->approver?->name ?? '-' }}</strong></td>
        </tr>
    </table>

    <div class="footer">
        Generated electronically by LIMS PT Bumi Menara Internusa — Confidential Quality Document
    </div>
</body>
</html>
