import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { ArrowLeft, Edit, Eye, FlaskConical, Clock } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import sampleService, {
  type ApiSample,
  type ApiSampleTestResult,
} from '@/services/sampleService';
import masterDataService, {
  type ApiProduct,
  type ApiSupplier,
} from '@/services/masterDataService';
import { formatDate, formatDateTime, formatStatus } from '@/utils/helpers';
import { useRole } from '@/contexts/RoleContext';
import type { Priority, SampleStatus } from '@/types';

export default function SampleDetail() {
  const { id } = useParams<{ id: string }>();
  const { hasPermission } = useRole();
  const [sample, setSample] = useState<ApiSample | null>(null);
  const [testResults, setTestResults] = useState<ApiSampleTestResult[]>([]);
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [suppliers, setSuppliers] = useState<ApiSupplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Edit form state
  const [editProductId, setEditProductId] = useState('');
  const [editSupplierId, setEditSupplierId] = useState('');
  const [editPriority, setEditPriority] = useState<Priority>('normal');
  const [editNotes, setEditNotes] = useState('');

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setActionError(null);
    try {
      const [sampleRes, testsRes] = await Promise.all([
        sampleService.getById(id),
        sampleService.getTestResults(id).catch(() => null),
      ]);
      const sampleData = sampleRes.data.data;
      setSample(sampleData);
      setTestResults(testsRes?.data?.data ?? []);
      setEditProductId(sampleData.product?.id ?? '');
      setEditSupplierId(sampleData.supplier?.id ?? '');
      setEditPriority(sampleData.priority);
      setEditNotes(sampleData.notes || '');
    } catch {
      setSample(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    masterDataService
      .getBundle()
      .then((res) => {
        setProducts(res.data.data.products ?? []);
        setSuppliers(res.data.data.suppliers ?? []);
      })
      .catch(() => {});
  }, [id]);

  const handleSaveEdit = async () => {
    if (!sample) return;
    setSaving(true);
    setActionError(null);
    try {
      const matchedProduct = products.find((p) => String(p.id) === editProductId);
      const res = await sampleService.update(sample.id, {
        product_id: editProductId ? Number(editProductId) : undefined,
        material_type_id: matchedProduct?.material_type_id,
        supplier_id: editSupplierId ? Number(editSupplierId) : undefined,
        priority: editPriority,
        notes: editNotes,
      });
      setSample(res.data.data);
      setEditOpen(false);
    } catch (err) {
      if (isAxiosError(err)) {
        const msg = (err.response?.data as { message?: string } | undefined)?.message;
        setActionError(msg || 'Failed to update sample.');
      } else {
        setActionError('Failed to update sample.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (newStatus: SampleStatus) => {
    if (!sample) return;
    setActionError(null);
    try {
      const res = await sampleService.update(sample.id, { status: newStatus });
      setSample(res.data.data);
    } catch (err) {
      if (isAxiosError(err)) {
        const msg = (err.response?.data as { message?: string } | undefined)?.message;
        setActionError(msg || 'Failed to update sample status.');
      }
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-muted-foreground">Loading sample details...</div>;
  }

  if (!sample) {
    return (
      <div className="space-y-4">
        <PageHeader title="Sample Not Found" />
        <Button asChild variant="outline">
          <Link to="/samples">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Samples
          </Link>
        </Button>
      </div>
    );
  }

  const timeline = [
    {
      label: 'Sample Registered',
      user: sample.receivedBy || 'Laboratory Staff',
      date: sample.createdAt,
      status: 'registered',
    },
    ...(sample.status !== 'registered'
      ? [
          {
            label: `Status updated to ${formatStatus(sample.status)}`,
            user: 'Laboratory Workflow',
            date: sample.updatedAt,
            status: sample.status,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={sample.sampleCode}
        description={sample.product?.name ?? ''}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {hasPermission('samples.edit') && (
              <Button variant="outline" onClick={() => setEditOpen(true)}>
                <Edit className="mr-2 h-4 w-4" />
                Edit Sample
              </Button>
            )}
            <Button variant="outline" asChild>
              <Link to="/samples">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to List
              </Link>
            </Button>
          </div>
        }
      />

      {actionError && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {actionError}
        </div>
      )}

      <Tabs defaultValue="details">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="tests">Test Results ({testResults.length})</TabsTrigger>
          <TabsTrigger value="history">Status History</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="mt-4 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Sample Information</CardTitle>
              <div className="flex items-center gap-2">
                <StatusBadge status={sample.priority} />
                <StatusBadge status={sample.status} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Sample Code</span>
                    <span className="font-medium">{sample.sampleCode}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Product Name</span>
                    <span className="font-medium">{sample.product?.name ?? '—'}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Material Type</span>
                    <span className="font-medium">{sample.materialType?.name ?? '—'}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Supplier</span>
                    <span className="font-medium">{sample.supplier?.name ?? '—'}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Batch Number</span>
                    <span className="font-medium">{sample.batchNumber}</span>
                  </div>
                </div>

                <div className="space-y-3 text-sm">
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Received Date</span>
                    <span className="font-medium">{formatDate(sample.receivedDate)}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Quantity</span>
                    <span className="font-medium">
                      {sample.quantity} {sample.unit}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Registered By</span>
                    <span className="font-medium">{sample.receivedBy || '—'}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Requested Tests</span>
                    <span className="font-medium capitalize">
                      {sample.requestedTestCategories?.length
                        ? sample.requestedTestCategories.join(', ')
                        : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Notes</span>
                    <span className="max-w-xs text-right font-medium">
                      {sample.notes || '—'}
                    </span>
                  </div>
                </div>
              </div>

              {hasPermission('samples.edit') && (
                <div className="mt-6 flex flex-wrap items-center gap-2 border-t pt-4">
                  <span className="mr-2 text-sm font-medium text-muted-foreground">
                    Update Workflow Status:
                  </span>
                  {(['registered', 'in_testing', 'pending_review', 'approved', 'retesting'] as SampleStatus[]).map(
                    (st) => (
                      <Button
                        key={st}
                        size="sm"
                        variant={sample.status === st ? 'default' : 'outline'}
                        onClick={() => handleStatusChange(st)}
                      >
                        {formatStatus(st)}
                      </Button>
                    )
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tests" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <FlaskConical className="h-5 w-5 text-teal-600" />
                Associated Test Results
              </CardTitle>
              <Button size="sm" asChild>
                <Link to="/testing/microbiology">Record New Test</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {testResults.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No test results recorded for this sample yet.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Parameter</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Value</TableHead>
                      <TableHead>Result</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Tested By</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {testResults.map((tr) => (
                      <TableRow key={tr.id}>
                        <TableCell className="font-medium">{tr.parameter?.name ?? '—'}</TableCell>
                        <TableCell className="capitalize">{tr.parameter?.category ?? '—'}</TableCell>
                        <TableCell>
                          {tr.numericValue ?? tr.textValue ?? '—'} {tr.unit}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={tr.evaluation} />
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={tr.status} />
                        </TableCell>
                        <TableCell>{tr.analyst ?? '—'}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" asChild>
                            <Link to={`/testing/${tr.id}`}>
                              <Eye className="h-4 w-4" />
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-navy-600" />
                Sample Lifecycle History
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {timeline.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-4 border-l-2 border-teal-500 pl-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{item.label}</p>
                        <StatusBadge status={item.status} />
                      </div>
                      <p className="text-sm text-muted-foreground">
                        By {item.user} • {formatDateTime(item.date)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Sample {sample.sampleCode}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Product</Label>
              <Select value={editProductId} onValueChange={setEditProductId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select product" />
                </SelectTrigger>
                <SelectContent>
                  {products.map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Supplier</Label>
              <Select value={editSupplierId} onValueChange={setEditSupplierId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select supplier" />
                </SelectTrigger>
                <SelectContent>
                  {suppliers.map((s) => (
                    <SelectItem key={s.id} value={String(s.id)}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Priority</Label>
              <Select value={editPriority} onValueChange={(v) => setEditPriority(v as Priority)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea value={editNotes} onChange={(e) => setEditNotes(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit} disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
