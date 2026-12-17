import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Eye,
  ChevronLeft,
  ChevronRight,
  History,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { StatusBadge } from '@/components/StatusBadge';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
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
import approvalService from '@/services/approvalService';
import { formatDate } from '@/utils/helpers';
import type { ApprovalRecord, ApprovalStatus } from '@/types';

type HistoryStatusFilter = 'all' | 'approved' | 'rejected' | 'returned';

const COMPLETED_STATUSES: ApprovalStatus[] = ['approved', 'rejected', 'returned'];
const PER_PAGE = 10;

function getCompletedDate(record: ApprovalRecord): string {
  if (record.history && record.history.length > 0) {
    const sorted = [...record.history].sort(
      (a, b) =>
        new Date(b.performedAt).getTime() - new Date(a.performedAt).getTime()
    );
    return sorted[0].performedAt;
  }
  return record.submittedAt;
}

export default function ApprovalHistory() {
  const [statusFilter, setStatusFilter] = useState<HistoryStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [records, setRecords] = useState<ApprovalRecord[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchHistory = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      if (statusFilter === 'all') {
        // Fetch completed records across all terminal statuses and paginate cleanly
        const response = await approvalService.getAll({
          page: 1,
          perPage: 1000,
        });

        const completed = response.data.filter((record) => {
          if (!COMPLETED_STATUSES.includes(record.status)) return false;
          if (!debouncedSearch) return true;
          const q = debouncedSearch.toLowerCase();
          return (
            record.sampleCode.toLowerCase().includes(q) ||
            record.productName.toLowerCase().includes(q) ||
            record.testParameter.toLowerCase().includes(q) ||
            record.submittedBy.toLowerCase().includes(q)
          );
        });
        const total = completed.length;
        const computedLastPage = Math.max(1, Math.ceil(total / PER_PAGE));
        const safePage = Math.min(page, computedLastPage);
        const start = (safePage - 1) * PER_PAGE;

        setRecords(completed.slice(start, start + PER_PAGE));
        setTotalRecords(total);
        setTotalPages(computedLastPage);
      } else {
        const response = await approvalService.getAll({
          status: statusFilter,
          page: 1,
          perPage: 1000,
        });

        const filtered = response.data.filter((record) => {
          if (!COMPLETED_STATUSES.includes(record.status)) return false;
          if (!debouncedSearch) return true;
          const q = debouncedSearch.toLowerCase();
          return (
            record.sampleCode.toLowerCase().includes(q) ||
            record.productName.toLowerCase().includes(q) ||
            record.testParameter.toLowerCase().includes(q) ||
            record.submittedBy.toLowerCase().includes(q)
          );
        });
        const total = filtered.length;
        const computedLastPage = Math.max(1, Math.ceil(total / PER_PAGE));
        const safePage = Math.min(page, computedLastPage);
        const start = (safePage - 1) * PER_PAGE;

        setRecords(filtered.slice(start, start + PER_PAGE));
        setTotalRecords(total);
        setTotalPages(computedLastPage);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load approval history.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, debouncedSearch, page]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleStatusChange = (value: string) => {
    setStatusFilter(value as HistoryStatusFilter);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Approval History"
        description="Audit trail of completed laboratory test result approvals, rejections, and returned submissions."
      />

      <Card>
        <CardContent className="p-6 space-y-5">
          {/* Filters & Search */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="w-full sm:w-52">
              <Select value={statusFilter} onValueChange={handleStatusChange}>
                <SelectTrigger aria-label="Filter by final status">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Completed</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                  <SelectItem value="returned">Returned</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search sample, product, parameter..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sample Code</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Test Parameter</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Final Result</TableHead>
                  <TableHead>Final Status</TableHead>
                  <TableHead>Submitted By</TableHead>
                  <TableHead>Completed Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-40 text-center">
                      <div className="flex items-center justify-center gap-2 text-muted-foreground">
                        <Loader2 className="h-5 w-5 animate-spin" />
                        <span>Loading approval history...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : records.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-40 text-center">
                      <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                        <History className="h-8 w-8 opacity-40" />
                        <p className="text-sm font-medium">
                          No historical approval records found
                        </p>
                        <p className="text-xs">
                          {debouncedSearch || statusFilter !== 'all'
                            ? 'Try clearing your search or changing the status filter.'
                            : 'Completed approval records will appear here once finalized.'}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  records.map((record) => (
                    <TableRow key={record.id}>
                      <TableCell className="font-mono font-medium">
                        {record.sampleCode}
                      </TableCell>
                      <TableCell>{record.productName}</TableCell>
                      <TableCell>{record.testParameter}</TableCell>
                      <TableCell className="font-semibold">
                        {record.value}{' '}
                        <span className="font-normal text-muted-foreground">
                          {record.unit}
                        </span>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={record.result} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={record.status} />
                      </TableCell>
                      <TableCell>{record.submittedBy}</TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatDate(getCompletedDate(record))}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="outline" size="sm" asChild>
                          <Link to={`/approvals/${record.id}`}>
                            <Eye className="mr-1.5 h-3.5 w-3.5" />
                            View
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-sm text-muted-foreground">
              Showing{' '}
              <span className="font-medium text-foreground">
                {records.length === 0 ? 0 : (page - 1) * PER_PAGE + 1}
              </span>{' '}
              to{' '}
              <span className="font-medium text-foreground">
                {(page - 1) * PER_PAGE + records.length}
              </span>{' '}
              of{' '}
              <span className="font-medium text-foreground">
                {totalRecords}
              </span>{' '}
              records
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || isLoading}
              >
                <ChevronLeft className="mr-1 h-4 w-4" />
                Previous
              </Button>
              <span className="px-2 text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages || isLoading}
              >
                Next
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
