import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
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
import { createSample } from '@/services/mockApi';
import { useRole } from '@/contexts/RoleContext';
import type { TestCategory } from '@/types';

const sampleSchema = z.object({
  productName: z.string().min(2, 'Product name must be at least 2 characters'),
  materialType: z.enum(['fish', 'shrimp', 'crab']),
  supplier: z.string().min(2, 'Supplier is required'),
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
  const { currentUser } = useRole();
  const [submitting, setSubmitting] = useState(false);
  const [successCode, setSuccessCode] = useState<string | null>(null);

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
      materialType: 'shrimp',
      receivedDate: new Date().toISOString().split('T')[0],
      quantity: 10,
      unit: 'kg',
      priority: 'normal',
      requestedTests: ['microbiology'],
      notes: '',
    },
  });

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
    try {
      const created = await createSample({
        ...data,
        status: 'registered',
        registeredBy: currentUser.name,
      });
      setSuccessCode(created.sampleCode);
      setTimeout(() => {
        navigate(`/samples/${created.id}`);
      }, 1000);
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
                  <Label htmlFor="productName">Product Name *</Label>
                  <Input
                    id="productName"
                    placeholder="e.g., Black Tiger Shrimp (Penaeus monodon)"
                    {...register('productName')}
                  />
                  {errors.productName && (
                    <p className="text-xs text-red-600">{errors.productName.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Material Type *</Label>
                  <Controller
                    name="materialType"
                    control={control}
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select material type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="fish">Fish</SelectItem>
                          <SelectItem value="shrimp">Shrimp</SelectItem>
                          <SelectItem value="crab">Crab</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                  {errors.materialType && (
                    <p className="text-xs text-red-600">{errors.materialType.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="supplier">Supplier *</Label>
                  <Input
                    id="supplier"
                    placeholder="e.g., PT Surya Alam Tunggal"
                    {...register('supplier')}
                  />
                  {errors.supplier && (
                    <p className="text-xs text-red-600">{errors.supplier.message}</p>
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
