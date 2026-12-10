import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, Plus, RotateCcw, Search } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  createTestResult,
  getSamples,
  getTestParameters,
  getTestResults,
  updateTestStatus,
} from '@/services/mockApi';
import { formatDate } from '@/utils/helpers';
import { useRole } from '@/contexts/RoleContext';
import type { Sample, TestParameter, TestResult } from '@/types';

const chemPhysSchema = z.object({
  sampleId: z.string().min(1, 'Select a sample'),
  parameterId: z.string().min(1, 'Select a test parameter'),
  value: z.string().min(1, 'Enter test result value'),
  notes: z.string().optional(),
});

type ChemPhysForm = z.infer<typeof chemPhysSchema>;

export default function ChemicalPhysicalTesting() {
  const { currentUser } = useRole();
  const [activeTab, setActiveTab] = useState<'chemical' | 'physical'>('chemical');
  const [results, setResults] = useState<TestResult[]>([]);
  const [samples, setSamples] = useState<Sample[]>([]);
  const [params, setParams] = useState<TestParameter[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    watch,
    reset,
    formState: { errors },
  } = useForm<ChemPhysForm>({
    resolver: zodResolver(chemPhysSchema),
    defaultValues: { sampleId: '', parameterId: '', value: '', notes: '' },
  });

  const selectedParamId = watch('parameterId');
  const selectedParam = params.find((p) => p.id === selectedParamId);

  const loadData = async () => {
    setLoading(true);
    try {
      const [res, sampleRes, paramRes] = await Promise.all([
        getTestResults({ category: activeTab, search, page, perPage: 10 }),
        getSamples({ perPage: 50 }),
        getTestParameters(activeTab),
      ]);
      setResults(res.data);
      setTotalPages(res.meta.lastPage);
      setSamples(sampleRes.data);
      setParams(paramRes);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeTab, search, page]);

  const onSubmit = async (data: ChemPhysForm) => {
    const sample = samples.find((s) => s.id === data.sampleId);
    const param = params.find((p) => p.id === data.parameterId);
    if (!sample || !param) return;

    const numVal = Number(data.value);
    let evalResult: 'pass' | 'fail' = 'pass';
    if (!Number.isNaN(numVal) && param.specification) {
      if (param.specification.max !== undefined && numVal > param.specification.max) evalResult = 'fail';
      if (param.specification.min !== undefined && numVal < param.specification.min) evalResult = 'fail';
    }

    setSubmitting(true);
    try {
      await createTestResult({
        sampleId: sample.id,
        sampleCode: sample.sampleCode,
        productName: sample.productName,
        materialType: sample.materialType,
        testParameter: param,
        value: Number.isNaN(numVal) ? data.value : numVal,
        unit: param.unit,
        specification: param.specification?.standard,
        result: evalResult,
        status: 'completed',
        testedBy: currentUser.name,
        testedAt: new Date().toISOString(),
        notes: data.notes,
      });
      setDialogOpen(false);
      reset();
      loadData();
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestRetest = async (id: string) => {
    await updateTestStatus(id, 'retest');
    loadData();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Chemical & Physical Testing"
        description={
          activeTab === 'chemical'
            ? 'pH, TVB-N, Histamine, Moisture, Protein, Fat, Heavy Metals'
            : 'Temperature, Weight, Size, Color, Texture, Packaging Condition, Glazing'
        }
        actions={
          <Button onClick={() => setDialogOpen(true)} className="bg-navy-800 hover:bg-navy-700">
            <Plus className="mr-2 h-4 w-4" /> Record {activeTab === 'chemical' ? 'Chemical' : 'Physical'} Test
          </Button>
        }
      />

      <Card>
        <CardContent className="pt-6">
          <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <Tabs
              value={activeTab}
              onValueChange={(v) => {
                setActiveTab(v as 'chemical' | 'physical');
                setPage(1);
                reset();
              }}
            >
              <TabsList>
                <TabsTrigger value="chemical">Chemical Testing</TabsTrigger>
                <TabsTrigger value="physical">Physical Testing</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search sample or parameter..."
                className="pl-9"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>

          {loading ? (
            <div className="py-10 text-center text-muted-foreground">Loading {activeTab} tests...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sample Code</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Parameter</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Specification</TableHead>
                  <TableHead>Result</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Tested By</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="py-8 text-center text-muted-foreground">
                      No {activeTab} test results found.
                    </TableCell>
                  </TableRow>
                ) : (
                  results.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{r.sampleCode}</TableCell>
                      <TableCell className="max-w-[150px] truncate">{r.productName}</TableCell>
                      <TableCell>{r.testParameter.name}</TableCell>
                      <TableCell>
                        {r.value} {r.unit}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {r.specification || r.testParameter.specification?.standard || '—'}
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
                        <div className="flex justify-end gap-1">
                          {r.result === 'fail' && r.status !== 'retest' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleRequestRetest(r.id)}
                              title="Initiate Retest"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          <Button variant="ghost" size="sm" asChild>
                            <Link to={`/testing/${r.id}`}>
                              <Eye className="h-4 w-4" />
                            </Link>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}

          <div className="mt-4 flex items-center justify-between border-t pt-4 text-sm text-muted-foreground">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="capitalize">Record {activeTab} Test Result</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Sample *</Label>
              <Controller
                name="sampleId"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select sample" />
                    </SelectTrigger>
                    <SelectContent>
                      {samples.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.sampleCode} — {s.productName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.sampleId && <p className="text-xs text-red-600">{errors.sampleId.message}</p>}
            </div>

            <div className="space-y-2">
              <Label>Parameter *</Label>
              <Controller
                name="parameterId"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select parameter" />
                    </SelectTrigger>
                    <SelectContent>
                      {params.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name} ({p.unit})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.parameterId && <p className="text-xs text-red-600">{errors.parameterId.message}</p>}
            </div>

            {selectedParam && (
              <div className="rounded-md bg-muted/60 p-3 text-xs text-muted-foreground">
                Method: {selectedParam.method || 'Standard Lab Method'} • Spec:{' '}
                {selectedParam.specification?.standard || 'Configurable'}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="cpValue">Measured Value ({selectedParam?.unit || 'unit'}) *</Label>
              <Input id="cpValue" placeholder="Enter value..." {...register('value')} />
              {errors.value && <p className="text-xs text-red-600">{errors.value.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="cpNotes">Notes (Optional)</Label>
              <Textarea id="cpNotes" rows={2} {...register('notes')} />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="bg-navy-800 hover:bg-navy-700">
                {submitting ? 'Saving...' : 'Save Result'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
