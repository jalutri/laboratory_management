import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Eye,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import approvalService from '@/services/approvalService';
import { useRole } from '@/contexts/RoleContext';
import { formatDate } from '@/utils/helpers';
import type { ApprovalRecord, ApprovalStatus, UserRole } from '@/types';

type ApprovalTab = 'pending_supervisor' | 'pending_manager' | 'all';

const PER_PAGE = 10;

function getDefaultTabForRole(role: UserRole): ApprovalTab {
  if (role === 'supervisor') return 'pending_supervisor';
  if (role === 'manager') return 'pending_manager';
  return 'all';
}

export default function ApprovalList() {
  const { currentRole } = useRole();

  const [activeTab, setActiveTab] = useState<ApprovalTab>(() =>
    getDefaultTabForRole(currentRole)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [records, setRecords] = useState<ApprovalRecord[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Sync default tab when role changes
  useEffect(() => {
    setActiveTab(getDefaultTabForRole(currentRole));
    setPage(1);
  }, [currentRole]);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchApprovals = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const statusFilter: ApprovalStatus | undefined =
        activeTab === 'all' ? undefined : activeTab;

      if (debouncedSearch) {
        const response = await approvalService.getAll({
          status: statusFilter,
          page: 1,
          perPage: 1000,
        });
        const query = debouncedSearch.toLowerCase();
        const filtered = response.data.filter(
          (record) =>
            record.sampleCode.toLowerCase().includes(query) ||
            record.productName.toLowerCase().includes(query) ||
            record.testParameter.toLowerCase().includes(query) ||
            record.submittedBy.toLowerCase().includes(query)
        );
        const total = filtered.length;
        const computedLastPage = Math.max(1, Math.ceil(total / PER_PAGE));
        const safePage = Math.min(page, computedLastPage);
        const start = (safePage - 1) * PER_PAGE;

        setRecords(filtered.slice(start, start + PER_PAGE));
        setTotalPages(computedLastPage);
        setTotalRecords(total);
      } else {
        const response = await approvalService.getAll({
          status: statusFilter,
          page,
          perPage: PER_PAGE,
        });

        setRecords(response.data);
        setTotalPages(Math.max(1, response.meta.lastPage));
        setTotalRecords(response.meta.total);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load approval records.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, debouncedSearch, page]);

  useEffect(() => {
    fetchApprovals();
  }, [fetchApprovals]);

  const handleTabChange = (value: string) => {
    setActiveTab(value as ApprovalTab);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Result Review & Approval"
        description="Multi-tier laboratory result verification workflow: Analyst submits results → Supervisor verifies & forwards → Manager gives final approval."
      />

      <Card>
        <CardContent className="p-6 space-y-5">
          {/* Tabs & Search Bar */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <Tabs value={activeTab} onValueChange={handleTabChange}>
              <TabsList>
                <TabsTrigger value="pending_supervisor">
                  Pending Supervisor
                </TabsTrigger>
                <TabsTrigger value="pending_manager">
                  Pending Manager
                </TabsTrigger>
                <TabsTrigger value="all">All</TabsTrigger>
              </TabsList>
            </Tabs>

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

          {/* Data Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sample Code</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Test Parameter</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>Result</TableHead>
                  <TableHead>Submitted By</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={10} className="h-40 text-center">
                      <div className="flex items-center justify-center gap-2 text-muted-foreground">
                        <Loader2 className="h-5 w-5 animate-spin" />
                        <span>Loading approval records...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : records.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="h-40 text-center">
                      <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                        <ClipboardCheck className="h-8 w-8 opacity-40" />
                        <p className="text-sm font-medium">
                          No approval records found
                        </p>
                        <p className="text-xs">
                          {debouncedSearch
                            ? 'Try adjusting your search query or switching tabs.'
                            : 'There are currently no records matching this stage.'}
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
                        {record.value}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {record.unit}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={record.result} />
                      </TableCell>
                      <TableCell>{record.submittedBy}</TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatDate(record.submittedAt)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={record.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="outline" size="sm" asChild>
                          <Link to={`/approvals/${record.id}`}>
                            <Eye className="mr-1.5 h-3.5 w-3.5" />
                            Review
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
