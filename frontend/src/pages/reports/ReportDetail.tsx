import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { isAxiosError } from 'axios';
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
import reportService, { type ApiLabReport } from '@/services/reportService';
import { formatDate } from '@/utils/helpers';

export function ReportDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [report, setReport] = useState<ApiLabReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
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
        const res = await reportService.getById(id);
        if (!active) return;
        setReport(res.data.data);
      } catch (err) {
        if (active) {
          if (isAxiosError(err)) {
            const msg = (err.response?.data as { message?: string } | undefined)?.message;
            setError(msg || 'Failed to load report.');
          } else {
            setError(err instanceof Error ? err.message : 'Failed to load report.');
          }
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

  const handleExportPdf = async () => {
    if (!report) return;
    setDownloading(true);
    try {
      await reportService.downloadPdf(report.id, `${report.reportNumber}.pdf`);
    } catch {
      setError('Failed to download PDF report.');
    } finally {
      setDownloading(false);
    }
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
      <div className="space-y-4">
        <Button variant="outline" onClick={() => navigate('/reports')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Reports
        </Button>
        <EmptyState
          icon={FileWarning}
          title="Report not found"
          description={error || 'The requested laboratory report could not be found.'}
        />
      </div>
    );
  }

  const firstSample = report.results?.[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${report.reportNumber}`}
        description={report.title}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => navigate('/reports')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <Button onClick={handleExportPdf} disabled={downloading}>
              {downloading ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Download className="h-4 w-4 mr-2" />
              )}
              {downloading ? 'Downloading...' : 'Export PDF'}
            </Button>
          </div>
        }
      />

      <Card className="border-t-4 border-t-navy-800">
        <CardContent className="p-6 sm:p-8 space-y-6">
          {/* Header Banner */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                PT Bumi Menara Internusa — QA/QC Laboratory
              </p>
              <h2 className="text-xl font-bold text-navy-900 mt-1">{report.title}</h2>
              <p className="text-sm text-muted-foreground mt-0.5 font-mono">
                {report.reportNumber} • Version {report.version}
              </p>
            </div>
            <StatusBadge status={report.status} className="self-start px-3 py-1 text-xs" />
          </div>

          <Separator />

          {/* Sample & Metadata */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
            <div className="space-y-2">
              <div className="flex justify-between border-b pb-1.5">
                <span className="text-muted-foreground">Sample Code</span>
                <span className="font-mono font-medium">{firstSample?.sampleCode || '—'}</span>
              </div>
              <div className="flex justify-between border-b pb-1.5">
                <span className="text-muted-foreground">Product</span>
                <span className="font-medium">{firstSample?.productName || '—'}</span>
              </div>
              <div className="flex justify-between border-b pb-1.5">
                <span className="text-muted-foreground">Material Type</span>
                <span className="font-medium">{firstSample?.materialType || '—'}</span>
              </div>
              <div className="flex justify-between border-b pb-1.5">
                <span className="text-muted-foreground">Batch Number</span>
                <span className="font-mono font-medium">{firstSample?.batchNumber || '—'}</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between border-b pb-1.5">
                <span className="text-muted-foreground">Created By</span>
                <span className="font-medium">{report.createdBy || '—'}</span>
              </div>
              <div className="flex justify-between border-b pb-1.5">
                <span className="text-muted-foreground">Reviewed By</span>
                <span className="font-medium">{report.reviewedBy || '—'}</span>
              </div>
              <div className="flex justify-between border-b pb-1.5">
                <span className="text-muted-foreground">Approved By</span>
                <span className="font-medium">{report.approvedBy || '—'}</span>
              </div>
              <div className="flex justify-between border-b pb-1.5">
                <span className="text-muted-foreground">Approval Date</span>
                <span className="font-medium">
                  {report.approvedAt ? formatDate(report.approvedAt) : '—'}
                </span>
              </div>
            </div>
          </div>

          {/* Analytical Results Table */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-navy-800 uppercase tracking-wide">
              Analytical Test Results
            </h3>
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sample</TableHead>
                    <TableHead>Parameter</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Result</TableHead>
                    <TableHead>Specification</TableHead>
                    <TableHead>Evaluation</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {!report.results || report.results.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="py-6 text-center text-muted-foreground">
                        No test results attached to this report.
                      </TableCell>
                    </TableRow>
                  ) : (
                    report.results.map((item, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-mono text-xs">{item.sampleCode || '—'}</TableCell>
                        <TableCell className="font-medium">{item.parameter || '—'}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {item.method || '—'}
                        </TableCell>
                        <TableCell className="font-medium whitespace-nowrap">
                          {item.value ?? '—'} {item.unit || ''}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {item.specification || '—'}
                        </TableCell>
                        <TableCell>
                          {item.evaluation ? <StatusBadge status={item.evaluation} /> : '—'}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          {report.notes && (
            <div className="rounded-lg bg-muted/40 p-4 text-sm">
              <p className="font-medium text-navy-800 mb-1">Remarks / Notes</p>
              <p className="text-muted-foreground">{report.notes}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default ReportDetail;
