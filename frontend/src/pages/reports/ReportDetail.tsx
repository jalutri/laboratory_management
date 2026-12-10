import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, FileWarning, Loader2 } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import EmptyState from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import * as mockApi from '@/services/mockApi';
import { formatDate, formatStatus } from '@/utils/helpers';
import type { LabReport, Sample } from '@/types';

export function ReportDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [report, setReport] = useState<LabReport | null>(null);
  const [sample, setSample] = useState<Sample | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function fetchDetail() {
      if (!id) {
        setError('Report ID is missing.');
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');
      try {
        const reportData = await mockApi.getLabReportById(id);
        if (!active) return;
        setReport(reportData);

        try {
          const sampleData = await mockApi.getSampleById(reportData.sampleId);
          if (active) setSample(sampleData);
        } catch {
          // Sample record might not exist in mock store; fallback gracefully
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load report.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchDetail();
    return () => {
      active = false;
    };
  }, [id]);

  const handleExportPdf = () => {
    window.alert('PDF export available after backend integration');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        Loading laboratory report...
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Report Not Found"
          actions={
            <Button variant="outline" onClick={() => navigate('/reports')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Reports
            </Button>
          }
        />
        <Card>
          <CardContent className="pt-6">
            <EmptyState
              icon={FileWarning}
              title="Unable to load report"
              description={error || 'The requested laboratory report could not be found.'}
              actionLabel="Back to Reports"
              onAction={() => navigate('/reports')}
            />
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalTests = report.testResults.length;
  const passedTests = report.testResults.filter((t) => t.result === 'pass').length;
  const failedTests = report.testResults.filter((t) => t.result === 'fail').length;
  const testedByName = report.testResults[0]?.testedBy || report.createdBy;
  const testedAtDate = report.testResults[0]?.testedAt || report.createdAt;
  const reviewedByName = report.reviewedBy || report.testResults.find((t) => t.reviewedBy)?.reviewedBy;
  const reviewedAtDate = report.testResults.find((t) => t.reviewedAt)?.reviewedAt;
  const approvedByName = report.approvedBy || report.testResults.find((t) => t.approvedBy)?.approvedBy;
  const approvedAtDate = report.approvedAt || report.testResults.find((t) => t.approvedAt)?.approvedAt;

  return (
    <div className="space-y-6">
      <PageHeader
        title={report.reportCode}
        description={report.title}
        actions={
          <>
            <Button variant="outline" onClick={() => navigate('/reports')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <Button onClick={handleExportPdf}>
              <Download className="h-4 w-4 mr-2" />
              Export PDF
            </Button>
          </>
        }
      />

      <Card className="max-w-4xl mx-auto border-2 shadow-sm bg-white">
        <CardContent className="p-8 sm:p-10 space-y-6">
          {/* Formal Document Header */}
          <div className="text-center space-y-1">
            <h2 className="text-xl sm:text-2xl font-bold tracking-wide text-gray-900 uppercase">
              PT BUMI MENARA INTERNUSA
            </h2>
            <p className="text-base font-medium text-gray-600">
              Laboratory Analysis Report
            </p>
            <p className="text-xs text-muted-foreground">
              Quality Assurance &amp; Seafood Testing Laboratory
            </p>
          </div>

          <Separator />

          {/* Report & Sample Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
            <div className="space-y-2 rounded-md bg-muted/30 p-4 border">
              <h3 className="font-semibold text-gray-900 uppercase text-xs tracking-wider mb-3">
                Report Information
              </h3>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Report Code:</span>
                <span className="font-mono font-medium">{report.reportCode}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Report Date:</span>
                <span className="font-medium">{formatDate(report.createdAt)}</span>
              </div>
              <div className="flex justify-between gap-4 items-center">
                <span className="text-muted-foreground">Status:</span>
                <StatusBadge status={report.status} />
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Prepared By:</span>
                <span className="font-medium">{report.createdBy}</span>
              </div>
            </div>

            <div className="space-y-2 rounded-md bg-muted/30 p-4 border">
              <h3 className="font-semibold text-gray-900 uppercase text-xs tracking-wider mb-3">
                Sample Information
              </h3>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Sample Code:</span>
                <span className="font-mono font-medium">{report.sampleCode}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Product:</span>
                <span className="font-medium text-right">{report.productName}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Material Type:</span>
                <span className="font-medium">{formatStatus(report.materialType)}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Supplier:</span>
                <span className="font-medium text-right">{sample?.supplier || '—'}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Batch Number:</span>
                <span className="font-mono font-medium">{sample?.batchNumber || '—'}</span>
              </div>
            </div>
          </div>

          {/* Test Results Table */}
          <div className="space-y-3">
            <h3 className="font-semibold text-gray-900 uppercase text-xs tracking-wider">
              Analytical Test Results
            </h3>
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>Parameter</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Unit</TableHead>
                    <TableHead>Specification</TableHead>
                    <TableHead>Result</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.testResults.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-6 text-muted-foreground">
                        No test results attached to this report.
                      </TableCell>
                    </TableRow>
                  ) : (
                    report.testResults.map((tr) => (
                      <TableRow key={tr.id}>
                        <TableCell className="font-medium">
                          {tr.testParameter.name}
                        </TableCell>
                        <TableCell>{formatStatus(tr.testParameter.category)}</TableCell>
                        <TableCell className="font-mono">{tr.value}</TableCell>
                        <TableCell>{tr.unit || tr.testParameter.unit}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {tr.specification || tr.testParameter.specification?.standard || '—'}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={tr.result} />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* Summary Section */}
          <div className="rounded-md border bg-muted/20 p-4 space-y-2 text-sm">
            <h3 className="font-semibold text-gray-900 uppercase text-xs tracking-wider">
              Summary &amp; Conclusion
            </h3>
            <p className="text-gray-700">
              Total Parameters Tested: <span className="font-semibold">{totalTests}</span> |{' '}
              Passed: <span className="font-semibold text-green-700">{passedTests}</span> |{' '}
              Failed: <span className="font-semibold text-red-700">{failedTests}</span>
            </p>
            <p className="text-gray-700">
              {report.notes ||
                (failedTests === 0 && totalTests > 0
                  ? 'All tested parameters comply with PT Bumi Menara Internusa internal quality specifications and regulatory standards.'
                  : totalTests === 0
                  ? 'Pending laboratory test data attachment.'
                  : 'One or more parameters did not meet specification requirements. Please refer to corrective action records.')}
            </p>
          </div>

          {/* Signatures Area */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6">
            <div className="text-center space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Tested By:
              </p>
              <div className="h-12 border-b border-gray-400 mx-4 flex items-end justify-center pb-1">
                <span className="text-xs italic text-muted-foreground">
                  {testedByName ? 'Digitally Signed' : '___'}
                </span>
              </div>
              <p className="text-sm font-medium text-gray-900">
                {testedByName || '___________________'}
              </p>
              <p className="text-xs text-muted-foreground">
                {testedAtDate ? formatDate(testedAtDate) : 'Date: ___'}
              </p>
            </div>

            <div className="text-center space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Reviewed By:
              </p>
              <div className="h-12 border-b border-gray-400 mx-4 flex items-end justify-center pb-1">
                <span className="text-xs italic text-muted-foreground">
                  {reviewedByName ? 'Digitally Verified' : '___'}
                </span>
              </div>
              <p className="text-sm font-medium text-gray-900">
                {reviewedByName || '___________________'}
              </p>
              <p className="text-xs text-muted-foreground">
                {reviewedAtDate ? formatDate(reviewedAtDate) : 'Date: ___'}
              </p>
            </div>

            <div className="text-center space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Approved By:
              </p>
              <div className="h-12 border-b border-gray-400 mx-4 flex items-end justify-center pb-1">
                <span className="text-xs italic text-muted-foreground">
                  {approvedByName ? 'Digitally Approved' : '___'}
                </span>
              </div>
              <p className="text-sm font-medium text-gray-900">
                {approvedByName || '___________________'}
              </p>
              <p className="text-xs text-muted-foreground">
                {approvedAtDate ? formatDate(approvedAtDate) : 'Date: ___'}
              </p>
            </div>
          </div>

          <Separator />

          {/* Formal Footer */}
          <div className="text-center text-xs text-muted-foreground">
            This report is generated by LIMS BMI
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default ReportDetail;
