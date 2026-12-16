import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { Eye, FlaskConical, Search, Plus } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import testingService, { type ApiTestResult } from '@/services/testingService';
import { useRole } from '@/contexts/RoleContext';
import { formatDate } from '@/utils/helpers';
import type { TestCategory } from '@/types';

export default function TestingOverview() {
  const { hasPermission } = useRole();
  const [results, setResults] = useState<ApiTestResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [counts, setCounts] = useState({
    total: 0,
    draft: 0,
    inReview: 0,
    approved: 0,
    retest: 0,
  });

  useEffect(() => {
    const fetchAllCounts = async () => {
      try {
        const all = await testingService.getAll({ per_page: 200 });
        const items = all.data.data;
        setCounts({
          total: all.data.meta.total,
          draft: items.filter((i) => i.status === 'draft').length,
          inReview: items.filter((i) =>
            ['pending_supervisor_review', 'pending_manager_approval'].includes(i.status)
          ).length,
          approved: items.filter((i) => i.status === 'approved').length,
          retest: items.filter((i) =>
            ['retest_required', 'returned_by_supervisor', 'returned_by_manager'].includes(i.status)
          ).length,
        });
      } catch {
        // Ignore count error; main table handles error state
      }
    };
    fetchAllCounts();
  }, []);

  useEffect(() => {
    let active = true;
    const loadResults = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await testingService.getAll({
          search: search.trim() || undefined,
          category: category !== 'all' ? (category as TestCategory) : undefined,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          page,
          per_page: 10,
        });
        if (!active) return;
        setResults(res.data.data);
        setTotalPages(Math.max(1, res.data.meta.lastPage));
        setTotal(res.data.meta.total);
      } catch (err) {
        if (!active) return;
        if (isAxiosError(err)) {
          const msg = (err.response?.data as { message?: string } | undefined)?.message;
          setError(msg || 'Failed to load test results.');
        } else {
          setError('Failed to load test results.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadResults();
    return () => {
      active = false;
    };
  }, [search, category, statusFilter, page]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Material Quality Testing"
        description="Overview of microbiology, chemical, and physical laboratory analyses"
        actions={
          hasPermission('testing.create') ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" asChild>
                <Link to="/testing/microbiology">
                  <Plus className="mr-2 h-4 w-4" /> Microbiology Test
                </Link>
              </Button>
              <Button asChild className="bg-navy-800 hover:bg-navy-700">
                <Link to="/testing/chemical-physical">
                  <FlaskConical className="mr-2 h-4 w-4" /> Chemical & Physical
                </Link>
              </Button>
            </div>
          ) : undefined
        }
      />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Total Tests</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-navy-800">{counts.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Draft</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{counts.draft}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">In Review</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{counts.inReview}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Approved</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{counts.approved}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Returned / Retest</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{counts.retest}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="mb-4 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <Tabs
              value={category}
              onValueChange={(val) => {
                setCategory(val);
                setPage(1);
              }}
            >
              <TabsList>
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="microbiology">Microbiology</TabsTrigger>
                <TabsTrigger value="chemical">Chemical</TabsTrigger>
                <TabsTrigger value="physical">Physical</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search sample, parameter, analyst..."
                  className="w-full pl-9 sm:w-64"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
              <Select
                value={statusFilter}
                onValueChange={(val) => {
                  setStatusFilter(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-full sm:w-44">
                  <SelectValue placeholder="Filter status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="pending_supervisor_review">Pending Supervisor</SelectItem>
                  <SelectItem value="pending_manager_approval">Pending Manager</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="returned_by_supervisor">Returned by Supervisor</SelectItem>
                  <SelectItem value="returned_by_manager">Returned by Manager</SelectItem>
                  <SelectItem value="retest_required">Retest Required</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {error && (
            <div className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-10 text-center text-muted-foreground">Loading test results...</div>
          ) : (
            <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sample Code</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Parameter</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Result</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Tested By</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="py-8 text-center text-muted-foreground">
                      No test results match your criteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  results.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium text-navy-700 whitespace-nowrap">
                        <Link to={`/testing/${r.id}`} className="hover:underline">
                          {r.sampleCode ?? '—'}
                        </Link>
                      </TableCell>
                      <TableCell className="max-w-[160px] truncate">{r.productName ?? '—'}</TableCell>
                      <TableCell>{r.parameter?.name ?? '—'}</TableCell>
                      <TableCell className="capitalize">{r.parameter?.category ?? '—'}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {r.numericValue ?? r.textValue ?? '—'} {r.unit}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={r.evaluation} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={r.status} />
                      </TableCell>
                      <TableCell>{r.analyst ?? '—'}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {formatDate(r.testedAt || r.createdAt || '')}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" asChild>
                          <Link to={`/testing/${r.id}`}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            </div>
          )}

          <div className="mt-4 flex items-center justify-between border-t pt-4 text-sm text-muted-foreground">
            <span>
              Page {page} of {totalPages} ({total} total results)
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
