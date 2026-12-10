import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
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
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  getSampleById,
  getTestResults,
  updateSample,
  updateSampleStatus,
} from '@/services/mockApi';
import { formatDate, formatDateTime, formatStatus } from '@/utils/helpers';
import { useRole } from '@/contexts/RoleContext';
import type { Priority, Sample, SampleStatus, TestResult } from '@/types';

export default function SampleDetail() {
  const { id } = useParams<{ id: string }>();
  const { hasPermission } = useRole();
  const [sample, setSample] = useState<Sample | null>(null);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Edit form state
  const [editProduct, setEditProduct] = useState('');
  const [editSupplier, setEditSupplier] = useState('');
  const [editPriority, setEditPriority] = useState<Priority>('normal');
  const [editNotes, setEditNotes] = useState('');

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [sampleData, testsRes] = await Promise.all([
        getSampleById(id),
        getTestResults({ sampleId: id, perPage: 50 }),
      ]);
      setSample(sampleData);
      setTestResults(testsRes.data);
      setEditProduct(sampleData.productName);
      setEditSupplier(sampleData.supplier);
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
  }, [id]);

  const handleSaveEdit = async () => {
    if (!sample) return;
    setSaving(true);
    try {
      const updated = await updateSample(sample.id, {
        productName: editProduct,
        supplier: editSupplier,
        priority: editPriority,
        notes: editNotes,
      });
      setSample(updated);
      setEditOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (newStatus: SampleStatus) => {
    if (!sample) return;
    const updated = await updateSampleStatus(sample.id, newStatus);
    setSample(updated);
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
      user: sample.registeredBy,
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
        description={sample.productName}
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
                    <span className="font-medium">{sample.productName}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Material Type</span>
                    <span className="font-medium capitalize">{sample.materialType}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Supplier</span>
                    <span className="font-medium">{sample.supplier}</span>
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
                    <span className="font-medium">{sample.registeredBy}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Requested Tests</span>
                    <span className="font-medium capitalize">
                      {sample.requestedTests.join(', ')}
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
                        <TableCell className="font-medium">{tr.testParameter.name}</TableCell>
                        <TableCell className="capitalize">{tr.testParameter.category}</TableCell>
                        <TableCell>
                          {tr.value} {tr.unit}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={tr.result} />
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={tr.status} />
                        </TableCell>
                        <TableCell>{tr.testedBy}</TableCell>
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
              <Label>Product Name</Label>
              <Input value={editProduct} onChange={(e) => setEditProduct(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Supplier</Label>
              <Input value={editSupplier} onChange={(e) => setEditSupplier(e.target.value)} />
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
