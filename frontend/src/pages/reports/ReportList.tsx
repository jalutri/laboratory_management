import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Info,
  Plus,
  Search,
  Eye,
  ChevronLeft,
  ChevronRight,
  Loader2,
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
import * as mockApi from '@/services/mockApi';
import { useRole } from '@/contexts/RoleContext';
import { formatDate, formatStatus, generateId } from '@/utils/helpers';
import type { LabReport, ReportStatus, Sample } from '@/types';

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
  const { currentUser } = useRole();
  const [reports, setReports] = useState<LabReport[]>([]);
  const [createdReports, setCreatedReports] = useState<LabReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Generate Report Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [samples, setSamples] = useState<Sample[]>([]);
  const [samplesLoading, setSamplesLoading] = useState(false);
  const [selectedSampleId, setSelectedSampleId] = useState('');
  const [reportTitle, setReportTitle] = useState('');
  const [reportNotes, setReportNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const response = await mockApi.getLabReports({
        search: search || undefined,
        status: activeTab === 'all' ? undefined : (activeTab as ReportStatus),
        page,
        perPage: PER_PAGE,
      });

      const matchingLocal = createdReports.filter((report) => {
        if (activeTab !== 'all' && report.status !== activeTab) return false;
        if (!search.trim()) return true;
        const q = search.trim().toLowerCase();
        return [
          report.reportCode,
          report.title,
          report.sampleCode,
          report.productName,
          report.createdBy,
        ].some((field) => field.toLowerCase().includes(q));
      });

      if (page === 1 && matchingLocal.length > 0) {
        setReports([...matchingLocal, ...response.data].slice(0, PER_PAGE));
        setTotalItems(response.meta.total + matchingLocal.length);
        setTotalPages(
          Math.max(1, Math.ceil((response.meta.total + matchingLocal.length) / PER_PAGE))
        );
      } else {
        setReports(response.data);
        setTotalItems(response.meta.total + matchingLocal.length);
        setTotalPages(response.meta.lastPage);
      }
    } catch (error) {
      console.error('Failed to load laboratory reports:', error);
      setReports([]);
    } finally {
      setLoading(false);
    }
  }, [activeTab, search, page, createdReports]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const loadSamplesForDialog = async () => {
    setSamplesLoading(true);
    try {
      const response = await mockApi.getSamples({ perPage: 100 });
      setSamples(response.data);
    } catch (error) {
      console.error('Failed to load samples:', error);
    } finally {
      setSamplesLoading(false);
    }
  };

  const handleOpenDialog = () => {
    setFormError('');
    setSelectedSampleId('');
    setReportTitle('');
    setReportNotes('');
    setDialogOpen(true);
    if (samples.length === 0) {
      loadSamplesForDialog();
    }
  };

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    setPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleSampleChange = (sampleId: string) => {
    setSelectedSampleId(sampleId);
    const sample = samples.find((s) => s.id === sampleId);
    if (sample && !reportTitle.trim()) {
      setReportTitle(`Laboratory Analysis Report - ${sample.productName}`);
    }
  };

  const handleGenerateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSampleId) {
      setFormError('Please select a sample.');
      return;
    }
    if (!reportTitle.trim()) {
      setFormError('Please enter a report title.');
      return;
    }

    const sample = samples.find((s) => s.id === selectedSampleId);
    if (!sample) {
      setFormError('Selected sample could not be found.');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      const testRes = await mockApi.getTestResults({
        sampleId: sample.id,
        perPage: 50,
      });

      const year = new Date().getFullYear();
      const seq = String(totalItems + createdReports.length + 1).padStart(4, '0');

      const newReport: LabReport = {
        id: generateId(),
        reportCode: `RPT-${year}-${seq}`,
        title: reportTitle.trim(),
        sampleId: sample.id,
        sampleCode: sample.sampleCode,
        productName: sample.productName,
        materialType: sample.materialType,
        testResults: testRes.data,
        status: 'draft',
        createdBy: currentUser.name,
        createdAt: new Date().toISOString(),
        notes: reportNotes.trim() || undefined,
      };

      setCreatedReports((prev) => [newReport, ...prev]);
      setDialogOpen(false);
      setPage(1);
    } catch (error) {
      console.error('Failed to generate report:', error);
      setFormError('Failed to generate report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laboratory Reports"
        description="Generate, review, and manage Certificates of Analysis and laboratory test reports."
        actions={
          <Button onClick={handleOpenDialog}>
            <Plus className="h-4 w-4 mr-2" />
            Generate Report
          </Button>
        }
      />

      <div className="flex items-start gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
        <Info className="h-4 w-4 mt-0.5 shrink-0 text-blue-600" />
        <p>Only samples with approved test results are eligible for final reporting</p>
      </div>

      <Card>
        <CardContent className="pt-6 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full lg:w-auto">
              <TabsList className="flex flex-wrap h-auto">
                {STATUS_TABS.map((tab) => (
                  <TabsTrigger key={tab.value} value={tab.value}>
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>

            <div className="relative w-full lg:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search report code, sample, product..."
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              Loading laboratory reports...
            </div>
          ) : reports.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No reports found"
              description="No laboratory reports match your current filter or search criteria."
              actionLabel="Generate Report"
              onAction={handleOpenDialog}
            />
          ) : (
            <>
              <div className="rounded-md border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Report Code</TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead>Sample Code</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead>Material Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created By</TableHead>
                      <TableHead>Created Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reports.map((report) => (
                      <TableRow key={report.id}>
                        <TableCell className="font-medium font-mono text-sm">
                          {report.reportCode}
                        </TableCell>
                        <TableCell className="max-w-[220px] truncate" title={report.title}>
                          {report.title}
                        </TableCell>
                        <TableCell className="font-mono text-sm">{report.sampleCode}</TableCell>
                        <TableCell>{report.productName}</TableCell>
                        <TableCell>{formatStatus(report.materialType)}</TableCell>
                        <TableCell>
                          <StatusBadge status={report.status} />
                        </TableCell>
                        <TableCell>{report.createdBy}</TableCell>
                        <TableCell>{formatDate(report.createdAt)}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" asChild>
                            <Link to={`/reports/${report.id}`}>
                              <Eye className="h-4 w-4 mr-1" />
                              View
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
                <p className="text-sm text-muted-foreground">
                  Showing {reports.length} of {totalItems} reports (Page {page} of {totalPages})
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
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Generate Laboratory Report</DialogTitle>
            <DialogDescription>
              Create a new laboratory analysis report from an existing sample record.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleGenerateReport} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="report-sample">Sample</Label>
              <Select
                value={selectedSampleId}
                onValueChange={handleSampleChange}
                disabled={samplesLoading}
              >
                <SelectTrigger id="report-sample">
                  <SelectValue
                    placeholder={samplesLoading ? 'Loading samples...' : 'Select a sample'}
                  />
                </SelectTrigger>
                <SelectContent>
                  {samples.map((sample) => (
                    <SelectItem key={sample.id} value={sample.id}>
                      {sample.sampleCode} — {sample.productName} ({formatStatus(sample.status)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="report-title">Report Title</Label>
              <Input
                id="report-title"
                placeholder="e.g., Certificate of Analysis - Frozen Shrimp"
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="report-notes">Notes</Label>
              <Textarea
                id="report-notes"
                placeholder="Optional remarks or analytical summary notes..."
                rows={3}
                value={reportNotes}
                onChange={(e) => setReportNotes(e.target.value)}
              />
            </div>

            {formError && (
              <p className="text-sm text-destructive">{formError}</p>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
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
