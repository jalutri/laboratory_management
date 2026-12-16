import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { isAxiosError } from 'axios';
import { AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import sampleService from '@/services/sampleService';
import masterDataService, {
  type ApiMaterialType,
  type ApiProduct,
  type ApiSupplier,
} from '@/services/masterDataService';
import type { TestCategory } from '@/types';

const sampleSchema = z.object({
  productId: z.string().min(1, 'Product is required'),
  materialTypeId: z.string().min(1, 'Material type is required'),
  supplierId: z.string().min(1, 'Supplier is required'),
  batchNumber: z.string().min(2, 'Batch number is required'),
  receivedDate: z.string().min(1, 'Received date is required'),
  quantity: z.coerce.number().positive('Quantity must be greater than 0'),
  unit: z.string().min(1, 'Unit is required'),
  priority: z.enum(['low', 'normal', 'high', 'urgent']),
  requestedTests: z
    .array(z.enum(['microbiology', 'chemical', 'physical']))
    .min(1, 'Select at least one test category'),
  notes: z.string().optional(),
});

type SampleFormData = z.infer<typeof sampleSchema>;

const TEST_CATEGORIES: { id: TestCategory; label: string; description: string }[] = [
  {
    id: 'microbiology',
    label: 'Microbiology',
    description: 'TPC, E. coli, Salmonella, Vibrio spp., S. aureus',
  },
  {
    id: 'chemical',
    label: 'Chemical',
    description: 'pH, TVB-N, Histamine, Moisture, Protein, Fat, Heavy Metals',
  },
  {
    id: 'physical',
    label: 'Physical',
    description: 'Temperature, Weight, Size, Color, Texture, Packaging, Glazing',
  },
];

export default function SampleRegister() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [successCode, setSuccessCode] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [materialTypes, setMaterialTypes] = useState<ApiMaterialType[]>([]);
  const [suppliers, setSuppliers] = useState<ApiSupplier[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
  } = useForm<SampleFormData>({
    resolver: zodResolver(sampleSchema),
    defaultValues: {
      productId: '',
      materialTypeId: '',
      supplierId: '',
      receivedDate: new Date().toISOString().split('T')[0],
      quantity: 10,
      unit: 'kg',
      priority: 'normal',
      requestedTests: ['microbiology'],
      notes: '',
    },
  });

  useEffect(() => {
    let active = true;
    masterDataService
      .getBundle()
      .then((res) => {
        if (!active) return;
        const bundle = res.data.data;
        setProducts(bundle.products ?? []);
        setMaterialTypes(bundle.materialTypes ?? []);
        setSuppliers(bundle.suppliers ?? []);
      })
      .catch(() => {
        if (active) setSubmitError('Failed to load master data options from API.');
      })
      .finally(() => {
        if (active) setLoadingOptions(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedTests = watch('requestedTests');

  const toggleTestCategory = (cat: TestCategory, checked: boolean) => {
    const current = selectedTests || [];
    if (checked && !current.includes(cat)) {
      setValue('requestedTests', [...current, cat], { shouldValidate: true });
    } else if (!checked) {
      setValue(
        'requestedTests',
        current.filter((c) => c !== cat),
        { shouldValidate: true }
      );
    }
  };

  const onSubmit = async (data: SampleFormData) => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const response = await sampleService.create({
        product_id: Number(data.productId),
        material_type_id: Number(data.materialTypeId),
        supplier_id: Number(data.supplierId),
        batch_number: data.batchNumber.trim(),
        received_date: data.receivedDate,
        quantity: data.quantity,
        unit: data.unit,
        priority: data.priority,
        requested_test_categories: data.requestedTests,
        notes: data.notes?.trim() || undefined,
      });
      const created = response.data.data;
      setSuccessCode(created.sampleCode);
      setTimeout(() => {
        navigate(`/samples/${created.id}`);
      }, 900);
    } catch (err) {
      if (isAxiosError(err)) {
        const respData = err.response?.data as
          | { message?: string; errors?: Record<string, string[]> }
          | undefined;
        const firstFieldErr = respData?.errors
          ? Object.values(respData.errors).flat()[0]
          : undefined;
        setSubmitError(
          firstFieldErr || respData?.message || 'Failed to register sample.'
        );
      } else {
        setSubmitError('Failed to register sample.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Register New Sample"
        description="Log incoming seafood raw material or finished product for laboratory analysis"
        actions={
          <Button variant="outline" asChild>
            <Link to="/samples">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Samples
            </Link>
          </Button>
        }
      />

      {successCode && (
        <div className="flex items-center gap-3 rounded-lg border border-green-200 bg-green-50 p-4 text-green-800">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-green-600" />
          <div>
            <p className="font-medium">Sample {successCode} registered successfully!</p>
            <p className="text-sm">Redirecting to sample details...</p>
          </div>
        </div>
      )}

      {submitError && (
        <div className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
          <p className="text-sm">{submitError}</p>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Sample Registration Form</CardTitle>
          <CardDescription>
            Enter sample identification, batch details, and requested laboratory test categories.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Product *</Label>
                  <Controller
                    name="productId"
                    control={control}
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        disabled={loadingOptions}
                        onValueChange={(val) => {
                          field.onChange(val);
                          const matched = products.find((p) => String(p.id) === val);
                          if (matched?.material_type_id) {
                            setValue('materialTypeId', String(matched.material_type_id), {
                              shouldValidate: true,
                            });
                          }
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue
                            placeholder={loadingOptions ? 'Loading products...' : 'Select product'}
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {products.map((p) => (
                            <SelectItem key={p.id} value={String(p.id)}>
                              {p.name} ({p.code})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  {errors.productId && (
                    <p className="text-xs text-red-600">{errors.productId.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Material Type *</Label>
                  <Controller
                    name="materialTypeId"
                    control={control}
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        disabled={loadingOptions}
                        onValueChange={field.onChange}
                      >
                        <SelectTrigger>
                          <SelectValue
                            placeholder={
                              loadingOptions ? 'Loading material types...' : 'Select material type'
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {materialTypes.map((mt) => (
                            <SelectItem key={mt.id} value={String(mt.id)}>
                              {mt.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  {errors.materialTypeId && (
                    <p className="text-xs text-red-600">{errors.materialTypeId.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Supplier *</Label>
                  <Controller
                    name="supplierId"
                    control={control}
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        disabled={loadingOptions}
                        onValueChange={field.onChange}
                      >
                        <SelectTrigger>
                          <SelectValue
                            placeholder={loadingOptions ? 'Loading suppliers...' : 'Select supplier'}
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {suppliers.map((s) => (
                            <SelectItem key={s.id} value={String(s.id)}>
                              {s.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  {errors.supplierId && (
                    <p className="text-xs text-red-600">{errors.supplierId.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="batchNumber">Batch Number *</Label>
                  <Input
                    id="batchNumber"
                    placeholder="e.g., BTH-2025-0142"
                    {...register('batchNumber')}
                  />
                  {errors.batchNumber && (
                    <p className="text-xs text-red-600">{errors.batchNumber.message}</p>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="receivedDate">Received Date *</Label>
                  <Input id="receivedDate" type="date" {...register('receivedDate')} />
                  {errors.receivedDate && (
                    <p className="text-xs text-red-600">{errors.receivedDate.message}</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="quantity">Quantity *</Label>
                    <Input id="quantity" type="number" step="0.1" {...register('quantity')} />
                    {errors.quantity && (
                      <p className="text-xs text-red-600">{errors.quantity.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>Unit *</Label>
                    <Controller
                      name="unit"
                      control={control}
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger>
                            <SelectValue placeholder="Unit" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="kg">kg</SelectItem>
                            <SelectItem value="g">g</SelectItem>
                            <SelectItem value="pcs">pcs</SelectItem>
                            <SelectItem value="boxes">boxes</SelectItem>
                            <SelectItem value="bags">bags</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Priority *</Label>
                  <Controller
                    name="priority"
                    control={control}
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select priority" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="normal">Normal</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="urgent">Urgent</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Notes (Optional)</Label>
                  <Textarea
                    id="notes"
                    rows={3}
                    placeholder="Cold-chain condition, packaging observations, or special instructions..."
                    {...register('notes')}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3 border-t pt-4">
              <Label>Requested Test Categories *</Label>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {TEST_CATEGORIES.map((cat) => {
                  const isChecked = selectedTests?.includes(cat.id) ?? false;
                  return (
                    <label
                      key={cat.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
                        isChecked ? 'border-navy-600 bg-navy-50/50' : 'hover:bg-muted/50'
                      }`}
                    >
                      <Checkbox
                        checked={isChecked}
                        onCheckedChange={(checked) => toggleTestCategory(cat.id, Boolean(checked))}
                      />
                      <div>
                        <p className="text-sm font-medium">{cat.label}</p>
                        <p className="text-xs text-muted-foreground">{cat.description}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
              {errors.requestedTests && (
                <p className="text-xs text-red-600">{errors.requestedTests.message}</p>
              )}
            </div>

            <div className="flex justify-end gap-3 border-t pt-4">
              <Button type="button" variant="outline" onClick={() => navigate('/samples')}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="bg-navy-800 hover:bg-navy-700">
                {submitting ? 'Registering...' : 'Register Sample'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
