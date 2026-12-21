import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import {
  FileText,
  Plus,
  Search,
  Eye,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Download,
} from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import EmptyState from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import reportService, { type ApiLabReport } from '@/services/reportService';
import testingService, { type ApiTestResult } from '@/services/testingService';
import { useRole } from '@/contexts/RoleContext';
import { formatDate } from '@/utils/helpers';
import type { ReportStatus } from '@/types';

const STATUS_TABS: Array<{ value: string; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'draft', label: 'Draft' },
  { value: 'pending_review', label: 'Pending Review' },
  { value: 'approved', label: 'Approved' },
  { value: 'published', label: 'Published' },
  { value: 'archived', label: 'Archived' },
];

const PER_PAGE = 8;

export function ReportList() {
  const { hasPermission } = useRole();
  const [reports, setReports] = useState<ApiLabReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Generate Report Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [approvedResults, setApprovedResults] = useState<ApiTestResult[]>([]);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [selectedSampleId, setSelectedSampleId] = useState('');
  const [reportTitle, setReportTitle] = useState('');
  const [reportNotes, setReportNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await reportService.getAll({
        search: search.trim() || undefined,
        status: activeTab === 'all' ? undefined : (activeTab as ReportStatus),
        page,
        per_page: PER_PAGE,
      });

      setReports(response.data.data);
      setTotalPages(Math.max(1, response.data.meta.lastPage));
      setTotalItems(response.data.meta.total);
    } catch (err) {
      if (isAxiosError(err)) {
        const msg = (err.response?.data as { message?: string } | undefined)?.message;
        setError(msg || 'Failed to load laboratory reports.');
      } else {
        setError('Failed to load laboratory reports.');
      }
      setReports([]);
    } finally {
      setLoading(false);
    }
  }, [activeTab, page, search]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const openGenerateDialog = async () => {
    setDialogOpen(true);
    setFormError('');
    setSelectedSampleId('');
    setReportTitle('');
    setReportNotes('');
    setResultsLoading(true);
    try {
      const res = await testingService.getAll({ status: 'approved', per_page: 100 });
      setApprovedResults(res.data.data);
    } catch {
      setApprovedResults([]);
      setFormError('Failed to load approved test results.');
    } finally {
      setResultsLoading(false);
    }
  };

  // Group approved results by sample
  const approvedSampleGroups = Array.from(
    approvedResults.reduce((map, tr) => {
      if (!map.has(tr.sampleId)) {
        map.set(tr.sampleId, {
          sampleId: tr.sampleId,
          sampleCode: tr.sampleCode || `Sample #${tr.sampleId}`,
          productName: tr.productName || 'Unknown Product',
          results: [] as ApiTestResult[],
        });
      }
      map.get(tr.sampleId)!.results.push(tr);
      return map;
    }, new Map<string, { sampleId: string; sampleCode: string; productName: string; results: ApiTestResult[] }>())
  ).map(([, v]) => v);

  const handleSampleSelect = (sampleId: string) => {
    setSelectedSampleId(sampleId);
    const group = approvedSampleGroups.find((g) => g.sampleId === sampleId);
    if (group && !reportTitle.trim()) {
      setReportTitle(`Certificate of Analysis — ${group.productName} (${group.sampleCode})`);
    }
  };

  const handleGenerateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const group = approvedSampleGroups.find((g) => g.sampleId === selectedSampleId);
    if (!group || group.results.length === 0) {
      setFormError('Please select a sample with approved test results.');
      return;
    }
    if (!reportTitle.trim()) {
      setFormError('Please enter a report title.');
      return;
    }

    setSubmitting(true);
    try {
      await reportService.generate({
        title: reportTitle.trim(),
        test_result_ids: group.results.map((r) => Number(r.id)),
        notes: reportNotes.trim() || undefined,
      });
      setDialogOpen(false);
      setPage(1);
      await loadReports();
    } catch (err) {
      if (isAxiosError(err)) {
        const resp = err.response?.data as
          | { message?: string; errors?: Record<string, string[]> }
          | undefined;
        const firstErr = resp?.errors ? Object.values(resp.errors).flat()[0] : undefined;
        setFormError(firstErr || resp?.message || 'Failed to generate report.');
      } else {
        setFormError('Failed to generate report.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laboratory Reports"
        description="Manage Certificates of Analysis (CoA), quality summaries, and approved laboratory reports"
        actions={
          hasPermission('reports.create') ? (
            <Button onClick={openGenerateDialog}>
              <Plus className="h-4 w-4 mr-2" />
              Generate Report
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardContent className="pt-6 space-y-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <Tabs
              value={activeTab}
              onValueChange={(val) => {
                setActiveTab(val);
                setPage(1);
              }}
            >
              <TabsList className="flex-wrap h-auto">
                {STATUS_TABS.map((tab) => (
                  <TabsTrigger key={tab.value} value={tab.value}>
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>

            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search report #, title, sample..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="pl-9"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              Loading laboratory reports...
            </div>
          ) : reports.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No laboratory reports found"
              description="Try adjusting your search or status filter, or generate a new report from approved test results."
            />
          ) : (
            <>
              <div className="rounded-md border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Report Code</TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead>Sample / Product</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created By</TableHead>
                      <TableHead>Approved By</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reports.map((report) => {
                      const firstSample = report.results?.[0];
                      return (
                        <TableRow key={report.id}>
                          <TableCell className="font-mono font-medium whitespace-nowrap">
                            <Link
                              to={`/reports/${report.id}`}
                              className="text-navy-700 hover:underline"
                            >
                              {report.reportNumber}
                            </Link>
                          </TableCell>
                          <TableCell className="max-w-[240px] truncate font-medium">
                            {report.title}
                          </TableCell>
                          <TableCell className="text-sm">
                            {firstSample ? (
                              <div>
                                <span className="font-mono text-xs">{firstSample.sampleCode}</span>
                                <p className="text-xs text-muted-foreground truncate max-w-[180px]">
                                  {firstSample.productName}
                                </p>
                              </div>
                            ) : (
                              '—'
                            )}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={report.status} />
                          </TableCell>
                          <TableCell>{report.createdBy || '—'}</TableCell>
                          <TableCell>{report.approvedBy || '—'}</TableCell>
                          <TableCell className="whitespace-nowrap">
                            {formatDate(report.approvedAt || report.createdAt || '')}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button variant="ghost" size="icon" asChild title="View Report">
                                <Link to={`/reports/${report.id}`}>
                                  <Eye className="h-4 w-4" />
                                </Link>
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                title="Download PDF"
                                onClick={() =>
                                  reportService.downloadPdf(report.id, `${report.reportNumber}.pdf`)
                                }
                              >
                                <Download className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <p className="text-sm text-muted-foreground">
                  Showing {reports.length} of {totalItems} reports
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Previous
                  </Button>
                  <span className="text-sm text-muted-foreground px-2">
                    Page {page} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages}
                  >
                    Next
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Generate Laboratory Report (CoA)</DialogTitle>
            <DialogDescription>
              Select a sample with approved test results to generate an official report.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleGenerateSubmit} className="space-y-4">
            {formError && (
              <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {formError}
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Sample (with Approved Results) *</Label>
              <Select
                value={selectedSampleId}
                onValueChange={handleSampleSelect}
                disabled={resultsLoading}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      resultsLoading
                        ? 'Loading approved results...'
                        : approvedSampleGroups.length === 0
                          ? 'No approved test results available'
                          : 'Select sample'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {approvedSampleGroups.map((g) => (
                    <SelectItem key={g.sampleId} value={g.sampleId}>
                      {g.sampleCode} — {g.productName} ({g.results.length} approved test)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Report Title *</Label>
              <Input
                required
                placeholder="e.g., Certificate of Analysis — Black Tiger Shrimp"
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Notes (Optional)</Label>
              <Textarea
                rows={2}
                placeholder="Summary remarks or QA disposition notes..."
                value={reportNotes}
                onChange={(e) => setReportNotes(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting || approvedSampleGroups.length === 0}>
                {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Generate Report
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default ReportList;
