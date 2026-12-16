import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import {
  Search,
  Plus,
  Eye,
  ChevronLeft,
  ChevronRight,
  Package,
} from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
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
import sampleService, { type ApiSample } from '@/services/sampleService';
import masterDataService, { type ApiMaterialType } from '@/services/masterDataService';
import { useRole } from '@/contexts/RoleContext';
import { formatDate } from '@/utils/helpers';
import type { SampleStatus } from '@/types';

const PER_PAGE = 10;

export default function SampleList() {
  const { hasPermission } = useRole();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [materialFilter, setMaterialFilter] = useState<string>('all');
  const [materialTypes, setMaterialTypes] = useState<ApiMaterialType[]>([]);
  const [page, setPage] = useState<number>(1);
  const [samples, setSamples] = useState<ApiSample[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [lastPage, setLastPage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    masterDataService
      .getBundle()
      .then((res) => {
        setMaterialTypes(res.data.data.materialTypes ?? []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function fetchSamples() {
      setLoading(true);
      setError(null);
      try {
        const res = await sampleService.getAll({
          search: search.trim() || undefined,
          status: statusFilter !== 'all' ? (statusFilter as SampleStatus) : undefined,
          material_type_id:
            materialFilter !== 'all' ? Number(materialFilter) : undefined,
          page,
          per_page: PER_PAGE,
        });

        if (!isMounted) return;
        setSamples(res.data.data);
        setTotal(res.data.meta.total);
        setLastPage(Math.max(1, res.data.meta.lastPage));
      } catch (err) {
        if (!isMounted) return;
        if (isAxiosError(err)) {
          const msg = (err.response?.data as { message?: string } | undefined)?.message;
          setError(msg || 'Failed to load samples from API.');
        } else {
          setError(err instanceof Error ? err.message : 'Failed to load samples.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchSamples();

    return () => {
      isMounted = false;
    };
  }, [search, statusFilter, materialFilter, page]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleStatusChange = (value: string) => {
    setStatusFilter(value);
    setPage(1);
  };

  const handleMaterialChange = (value: string) => {
    setMaterialFilter(value);
    setPage(1);
  };

  const startIndex = samples.length === 0 ? 0 : (page - 1) * PER_PAGE + 1;
  const endIndex = (page - 1) * PER_PAGE + samples.length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sample Management"
        description="Manage incoming seafood samples, track testing progress, and inspect sample details."
        actions={
          hasPermission('samples.create') ? (
            <Button asChild>
              <Link to="/samples/register">
                <Plus className="mr-2 h-4 w-4" />
                Register Sample
              </Link>
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardContent className="p-6 space-y-5">
          {/* Search & Filters */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search code, product, supplier, batch..."
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Select value={statusFilter} onValueChange={handleStatusChange}>
                <SelectTrigger className="w-full sm:w-44">
                  <SelectValue placeholder="Filter by Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="registered">Registered</SelectItem>
                  <SelectItem value="in_testing">In Testing</SelectItem>
                  <SelectItem value="pending_review">Pending Review</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                  <SelectItem value="retesting">Retesting</SelectItem>
                </SelectContent>
              </Select>

              <Select value={materialFilter} onValueChange={handleMaterialChange}>
                <SelectTrigger className="w-full sm:w-44">
                  <SelectValue placeholder="Material Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Materials</SelectItem>
                  {materialTypes.map((mt) => (
                    <SelectItem key={mt.id} value={String(mt.id)}>
                      {mt.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {error && (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}

          {/* Samples Table */}
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sample Code</TableHead>
                  <TableHead>Product Name</TableHead>
                  <TableHead>Material Type</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Batch #</TableHead>
                  <TableHead>Received Date</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-36 text-center text-muted-foreground">
                      Loading...
                    </TableCell>
                  </TableRow>
                ) : samples.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-36 text-center">
                      <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                        <Package className="h-8 w-8 opacity-40" />
                        <p className="text-sm font-medium">No samples found</p>
                        <p className="text-xs">
                          Try adjusting your search or filter criteria.
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  samples.map((sample) => (
                    <TableRow key={sample.id}>
                      <TableCell className="font-mono font-medium">
                        <Link
                          to={`/samples/${sample.id}`}
                          className="text-primary hover:underline"
                        >
                          {sample.sampleCode}
                        </Link>
                      </TableCell>
                      <TableCell className="font-medium">
                        {sample.product?.name ?? '—'}
                      </TableCell>
                      <TableCell>{sample.materialType?.name ?? '—'}</TableCell>
                      <TableCell>{sample.supplier?.name ?? '—'}</TableCell>
                      <TableCell className="font-mono text-xs">
                        {sample.batchNumber}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatDate(sample.receivedDate)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={sample.priority} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={sample.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" asChild>
                          <Link
                            to={`/samples/${sample.id}`}
                            aria-label={`View sample ${sample.sampleCode}`}
                          >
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

          {/* Pagination */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Showing {startIndex} to {endIndex} of {total} results
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || loading}
              >
                <ChevronLeft className="mr-1 h-4 w-4" />
                Previous
              </Button>
              <span className="text-sm text-muted-foreground px-2">
                Page {page} of {lastPage}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
                disabled={page >= lastPage || loading}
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
