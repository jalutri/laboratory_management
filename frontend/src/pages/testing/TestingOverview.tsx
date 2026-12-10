import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
import { getTestResults } from '@/services/mockApi';
import { formatDate } from '@/utils/helpers';
import type { TestResult } from '@/types';

export default function TestingOverview() {
  const [results, setResults] = useState<TestResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [counts, setCounts] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
    retest: 0,
  });

  useEffect(() => {
    const fetchAllCounts = async () => {
      const all = await getTestResults({ perPage: 200 });
      const items = all.data;
      setCounts({
        total: items.length,
        pending: items.filter((i) => i.status === 'pending').length,
        inProgress: items.filter((i) => i.status === 'in_progress').length,
        completed: items.filter((i) => ['completed', 'reviewed', 'approved'].includes(i.status)).length,
        retest: items.filter((i) => i.status === 'retest').length,
      });
    };
    fetchAllCounts();
  }, []);

  useEffect(() => {
    const loadResults = async () => {
      setLoading(true);
      try {
        const res = await getTestResults({
          search,
          category,
          status: statusFilter,
          page,
          perPage: 10,
        });
        setResults(res.data);
        setTotalPages(res.meta.lastPage);
        setTotal(res.meta.total);
      } finally {
        setLoading(false);
      }
    };
    loadResults();
  }, [search, category, statusFilter, page]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Material Quality Testing"
        description="Overview of microbiology, chemical, and physical laboratory analyses"
        actions={
          <div className="flex gap-2">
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
            <CardTitle className="text-xs font-medium text-muted-foreground">Pending</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{counts.pending}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">In Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{counts.inProgress}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{counts.completed}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Needs Retest</CardTitle>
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
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="reviewed">Reviewed</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="retest">Retest</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {loading ? (
            <div className="py-10 text-center text-muted-foreground">Loading test results...</div>
          ) : (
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
                      <TableCell className="font-medium text-navy-700">
                        <Link to={`/testing/${r.id}`} className="hover:underline">
                          {r.sampleCode}
                        </Link>
                      </TableCell>
                      <TableCell className="max-w-[160px] truncate">{r.productName}</TableCell>
                      <TableCell>{r.testParameter.name}</TableCell>
                      <TableCell className="capitalize">{r.testParameter.category}</TableCell>
                      <TableCell>
                        {r.value} {r.unit}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={r.result} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={r.status} />
                      </TableCell>
                      <TableCell>{r.testedBy}</TableCell>
                      <TableCell>{formatDate(r.testedAt)}</TableCell>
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
