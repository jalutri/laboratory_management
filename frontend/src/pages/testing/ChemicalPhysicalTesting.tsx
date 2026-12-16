import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { isAxiosError } from 'axios';
import { Eye, Plus, Search } from 'lucide-react';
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
import testingService, {
  type ApiEquipmentOption,
  type ApiTestResult,
} from '@/services/testingService';
import sampleService, { type ApiSample } from '@/services/sampleService';
import masterDataService, { type ApiTestParameter } from '@/services/masterDataService';
import { useRole } from '@/contexts/RoleContext';
import { formatDate } from '@/utils/helpers';

const chemPhysSchema = z.object({
  sampleId: z.string().min(1, 'Select a sample'),
  parameterId: z.string().min(1, 'Select a test parameter'),
  equipmentId: z.string().optional(),
  value: z.string().min(1, 'Enter test result value'),
  notes: z.string().optional(),
});

type ChemPhysForm = z.infer<typeof chemPhysSchema>;

export default function ChemicalPhysicalTesting() {
  const { hasPermission } = useRole();
  const [activeTab, setActiveTab] = useState<'chemical' | 'physical'>('chemical');
  const [results, setResults] = useState<ApiTestResult[]>([]);
  const [samples, setSamples] = useState<ApiSample[]>([]);
  const [allParams, setAllParams] = useState<ApiTestParameter[]>([]);
  const [equipmentList, setEquipmentList] = useState<ApiEquipmentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const params = allParams.filter((p) => p.category?.code === activeTab);

  const {
    register,
    handleSubmit,
    control,
    watch,
    reset,
    formState: { errors },
  } = useForm<ChemPhysForm>({
    resolver: zodResolver(chemPhysSchema),
    defaultValues: { sampleId: '', parameterId: '', equipmentId: '', value: '', notes: '' },
  });

  const selectedParamId = watch('parameterId');
  const selectedParam = params.find((p) => String(p.id) === selectedParamId);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [res, sampleRes, masterRes, eqRes] = await Promise.all([
        testingService.getAll({
          category: activeTab,
          search: search.trim() || undefined,
          page,
          per_page: 10,
        }),
        sampleService.getAll({ per_page: 100 }),
        masterDataService.getBundle(),
        testingService.getEquipmentList().catch(() => null),
      ]);
      setResults(res.data.data);
      setTotalPages(Math.max(1, res.data.meta.lastPage));
      setSamples(sampleRes.data.data);
      setAllParams(masterRes.data.data.testParameters ?? []);
      setEquipmentList(eqRes?.data?.data ?? []);
    } catch (err) {
      if (isAxiosError(err)) {
        const msg = (err.response?.data as { message?: string } | undefined)?.message;
        setError(msg || `Failed to load ${activeTab} tests.`);
      } else {
        setError(`Failed to load ${activeTab} tests.`);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeTab, search, page]);

  const onSubmit = async (data: ChemPhysForm) => {
    const param = params.find((p) => String(p.id) === data.parameterId);
    if (!param) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      const reqRes = await testingService.getTestRequestsBySample(data.sampleId);
      let reqParamId: number | null = null;
      for (const req of reqRes.data.data) {
        const found = req.parameters?.find((p) => p.parameterId === String(param.id));
        if (found) {
          reqParamId = Number(found.id);
          break;
        }
      }

      if (!reqParamId) {
        const createdReq = await testingService.createTestRequest({
          sample_id: Number(data.sampleId),
          parameter_ids: [param.id],
        });
        reqParamId = Number(createdReq.data.data.parameters?.[0]?.id);
      }

      if (!reqParamId) {
        throw new Error('Could not resolve test request parameter.');
      }

      const isNumeric = param.data_type === 'numeric' && !Number.isNaN(Number(data.value));
      await testingService.create({
        test_request_parameter_id: reqParamId,
        equipment_id: data.equipmentId ? Number(data.equipmentId) : undefined,
        numeric_value: isNumeric ? Number(data.value) : undefined,
        text_value: isNumeric ? undefined : data.value.trim(),
        notes: data.notes?.trim() || undefined,
        submit: true,
      });

      setDialogOpen(false);
      reset();
      loadData();
    } catch (err) {
      if (isAxiosError(err)) {
        const resp = err.response?.data as
          | { message?: string; errors?: Record<string, string[]> }
          | undefined;
        const firstErr = resp?.errors ? Object.values(resp.errors).flat()[0] : undefined;
        setSubmitError(firstErr || resp?.message || 'Failed to record test result.');
      } else {
        setSubmitError(err instanceof Error ? err.message : 'Failed to record test result.');
      }
    } finally {
      setSubmitting(false);
    }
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
          hasPermission('testing.create') ? (
            <Button
              onClick={() => {
                setSubmitError(null);
                setDialogOpen(true);
              }}
              className="bg-navy-800 hover:bg-navy-700"
            >
              <Plus className="mr-2 h-4 w-4" /> Record {activeTab === 'chemical' ? 'Chemical' : 'Physical'} Test
            </Button>
          ) : undefined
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

          {error && (
            <div className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-10 text-center text-muted-foreground">Loading {activeTab} tests...</div>
          ) : (
            <div className="overflow-x-auto">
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
                      <TableCell className="font-medium whitespace-nowrap">{r.sampleCode ?? '—'}</TableCell>
                      <TableCell className="max-w-[150px] truncate">{r.productName ?? '—'}</TableCell>
                      <TableCell>{r.parameter?.name ?? '—'}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {r.numericValue ?? r.textValue ?? '—'} {r.unit}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {r.specificationSnapshot?.standard_label || '—'}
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
            {submitError && (
              <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {submitError}
              </div>
            )}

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
                          {s.sampleCode} — {s.product?.name ?? 'Unknown Product'}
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
                        <SelectItem key={p.id} value={String(p.id)}>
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
                Method: {selectedParam.method?.name || 'Standard Lab Method'} •{' '}
                {selectedParam.requires_calibrated_equipment
                  ? 'Requires calibrated equipment'
                  : 'Equipment optional'}
              </div>
            )}

            <div className="space-y-2">
              <Label>
                Equipment {selectedParam?.requires_calibrated_equipment ? '*' : '(Optional)'}
              </Label>
              <Controller
                name="equipmentId"
                control={control}
                render={({ field }) => (
                  <Select value={field.value || ''} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select equipment" />
                    </SelectTrigger>
                    <SelectContent>
                      {equipmentList.map((eq) => (
                        <SelectItem key={eq.id} value={eq.id}>
                          {eq.name} ({eq.equipmentCode}) — {eq.calibrationStatus}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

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
