import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  ChevronLeft,
  ChevronRight,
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
import * as mockApi from '@/services/mockApi';
import { formatDate } from '@/utils/helpers';
import type { LabReport } from '@/types';

const PER_PAGE = 8;

export function ReportArchive() {
  const [reports, setReports] = useState<LabReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'archived'>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;

    async function fetchArchivedAndPublished() {
      setLoading(true);
      try {
        const [archivedRes, publishedRes] = await Promise.all([
          mockApi.getLabReports({ status: 'archived', perPage: 100 }),
          mockApi.getLabReports({ status: 'published', perPage: 100 }),
        ]);
        if (!active) return;
        const combined = [...publishedRes.data, ...archivedRes.data].sort(
          (a, b) =>
            new Date(b.approvedAt || b.createdAt).getTime() -
            new Date(a.approvedAt || a.createdAt).getTime()
        );
        setReports(combined);
      } catch (error) {
        console.error('Failed to load archived reports:', error);
        if (active) setReports([]);
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchArchivedAndPublished();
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
      return [
        report.reportCode,
        report.title,
        report.sampleCode,
        report.productName,
      ].some((field) => field.toLowerCase().includes(q));
    });
  }, [reports, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredReports.length / PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const paginatedReports = filteredReports.slice(
    (currentPage - 1) * PER_PAGE,
    currentPage * PER_PAGE
  );

  const handleStatusChange = (value: 'all' | 'published' | 'archived') => {
    setStatusFilter(value);
    setPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Document Archive"
        description="Browse published and archived laboratory analysis reports for compliance and audit retrieval."
      />

      <Card>
        <CardContent className="pt-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search report code, title, sample..."
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="w-full sm:w-52">
              <Select
                value={statusFilter}
                onValueChange={(val) =>
                  handleStatusChange(val as 'all' | 'published' | 'archived')
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Published &amp; Archived</SelectItem>
                  <SelectItem value="published">Published Only</SelectItem>
                  <SelectItem value="archived">Archived Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              Loading document archive...
            </div>
          ) : paginatedReports.length === 0 ? (
            <EmptyState
              icon={Archive}
              title="No archived documents"
              description="No published or archived reports match your current filter."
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
                      <TableHead>Status</TableHead>
                      <TableHead>Archived / Published Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedReports.map((report) => (
                      <TableRow key={report.id}>
                        <TableCell className="font-mono text-sm font-medium">
                          {report.reportCode}
                        </TableCell>
                        <TableCell className="max-w-[240px] truncate" title={report.title}>
                          {report.title}
                        </TableCell>
                        <TableCell className="font-mono text-sm">{report.sampleCode}</TableCell>
                        <TableCell>{report.productName}</TableCell>
                        <TableCell>
                          <StatusBadge status={report.status} />
                        </TableCell>
                        <TableCell>
                          {formatDate(report.approvedAt || report.createdAt)}
                        </TableCell>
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
                  Showing {paginatedReports.length} of {filteredReports.length} documents (Page{' '}
                  {currentPage} of {totalPages})
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage <= 1}
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage >= totalPages}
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
