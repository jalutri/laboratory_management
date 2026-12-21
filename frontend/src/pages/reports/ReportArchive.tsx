import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Loader2,
  Search,
} from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import EmptyState from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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

const PER_PAGE = 8;

export function ReportArchive() {
  const [reports, setReports] = useState<ApiLabReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'approved' | 'published' | 'archived'>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;

    async function fetchArchive() {
      setLoading(true);
      setError(null);
      try {
        const res = await reportService.getAll({ per_page: 100 });
        if (!active) return;
        const finalReports = res.data.data
          .filter((r) => ['approved', 'published', 'archived'].includes(r.status))
          .sort(
            (a, b) =>
              new Date(b.approvedAt || b.createdAt || 0).getTime() -
              new Date(a.approvedAt || a.createdAt || 0).getTime()
          );
        setReports(finalReports);
      } catch (err) {
        if (!active) return;
        if (isAxiosError(err)) {
          const msg = (err.response?.data as { message?: string } | undefined)?.message;
          setError(msg || 'Failed to load report archive.');
        } else {
          setError('Failed to load report archive.');
        }
        setReports([]);
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchArchive();
    return () => {
      active = false;
    };
  }, []);

  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      if (statusFilter !== 'all' && report.status !== statusFilter) {
        return false;
      }
      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      const firstSample = report.results?.[0];
      return [
        report.reportNumber,
        report.title,
        firstSample?.sampleCode || '',
        firstSample?.productName || '',
      ].some((v) => v.toLowerCase().includes(q));
    });
  }, [reports, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredReports.length / PER_PAGE));
  const paginated = filteredReports.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Report Archive"
        description="Repository of approved, published, and archived laboratory Certificates of Analysis"
      />

      <Card>
        <CardContent className="pt-6 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search report code, title, sample..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="pl-9"
              />
            </div>

            <Select
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(val as 'all' | 'approved' | 'published' | 'archived');
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Filter status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Final Reports</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="published">Published</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {error && (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              Loading report archive...
            </div>
          ) : paginated.length === 0 ? (
            <EmptyState
              icon={Archive}
              title="No archived reports found"
              description="Approved and published reports will appear here automatically."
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
                      <TableHead>Approved By</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginated.map((report) => {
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
                          <TableCell>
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
                          <TableCell>{report.approvedBy || '—'}</TableCell>
                          <TableCell className="whitespace-nowrap">
                            {formatDate(report.approvedAt || report.createdAt || '')}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={report.status} />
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
                  Showing {paginated.length} of {filteredReports.length} reports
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
    </div>
  );
}

export default ReportArchive;
