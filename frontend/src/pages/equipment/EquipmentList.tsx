import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Wrench,
  CheckCircle2,
  AlertTriangle,
  Clock,
  XCircle,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { isAxiosError } from 'axios';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import ConfirmDialog from '@/components/ConfirmDialog';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import equipmentService, {
  type ApiEquipment,
  type ApiEquipmentOperationalStatus,
} from '@/services/equipmentService';
import masterDataService, { type ApiEquipmentCategory } from '@/services/masterDataService';
import { useRole } from '@/contexts/RoleContext';
import { formatDate } from '@/utils/helpers';

const EQUIPMENT_STATUS_OPTIONS: Array<{
  value: ApiEquipmentOperationalStatus | 'all';
  label: string;
}> = [
  { value: 'all', label: 'All Statuses' },
  { value: 'available', label: 'Available' },
  { value: 'in_use', label: 'In Use' },
  { value: 'under_maintenance', label: 'Under Maintenance' },
  { value: 'out_of_service', label: 'Out of Service' },
];

const PER_PAGE = 10;

const registerEquipmentSchema = z.object({
  name: z.string().trim().min(1, 'Equipment name is required'),
  categoryId: z.string().min(1, 'Category is required'),
  manufacturer: z.string().trim().min(1, 'Manufacturer is required'),
  model: z.string().trim().min(1, 'Model is required'),
  serialNumber: z.string().trim().min(1, 'Serial number is required'),
  location: z.string().trim().min(1, 'Location is required'),
  purchaseDate: z.string().min(1, 'Purchase date is required'),
  warrantyExpiry: z.string().optional(),
  notes: z.string().optional(),
});

type RegisterEquipmentFormValues = z.infer<typeof registerEquipmentSchema>;

interface EquipmentSummaryCounts {
  total: number;
  operational: number;
  needsCalibration: number;
  underMaintenance: number;
  outOfService: number;
}

export default function EquipmentList() {
  const { hasPermission } = useRole();
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [categories, setCategories] = useState<ApiEquipmentCategory[]>([]);
  const [page, setPage] = useState(1);

  const [equipmentList, setEquipmentList] = useState<ApiEquipment[]>([]);
  const [summaryCounts, setSummaryCounts] = useState<EquipmentSummaryCounts>({
    total: 0,
    operational: 0,
    needsCalibration: 0,
    underMaintenance: 0,
    outOfService: 0,
  });
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingEquipment, setEditingEquipment] = useState<ApiEquipment | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ApiEquipment | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RegisterEquipmentFormValues>({
    resolver: zodResolver(registerEquipmentSchema),
    defaultValues: {
      name: '',
      categoryId: '',
      manufacturer: '',
      model: '',
      serialNumber: '',
      location: '',
      purchaseDate: new Date().toISOString().slice(0, 10),
      warrantyExpiry: '',
      notes: '',
    },
  });

  useEffect(() => {
    masterDataService
      .getBundle()
      .then((res) => {
        setCategories(res.data.data.equipmentCategories ?? []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchSummaryCounts = useCallback(async () => {
    try {
      const allRes = await equipmentService.getAll({ page: 1, per_page: 200 });
      const items = allRes.data.data;
      setSummaryCounts({
        total: allRes.data.meta.total,
        operational: items.filter((e) => ['available', 'in_use'].includes(e.operationalStatus)).length,
        needsCalibration: items.filter((e) =>
          ['due_soon', 'overdue', 'out_of_tolerance'].includes(e.calibrationStatus)
        ).length,
        underMaintenance: items.filter((e) => e.operationalStatus === 'under_maintenance').length,
        outOfService: items.filter((e) => e.operationalStatus === 'out_of_service').length,
      });
    } catch {
      // Summary count errors are surfaced by the main table fetch if API fails
    }
  }, []);

  const fetchEquipment = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await equipmentService.getAll({
        search: debouncedSearch || undefined,
        status:
          statusFilter !== 'all'
            ? (statusFilter as ApiEquipmentOperationalStatus)
            : undefined,
        equipment_category_id:
          categoryFilter !== 'all' ? Number(categoryFilter) : undefined,
        page,
        per_page: PER_PAGE,
      });

      setEquipmentList(response.data.data);
      setTotalPages(Math.max(1, response.data.meta.lastPage));
      setTotalRecords(response.data.meta.total);
    } catch (err) {
      if (isAxiosError(err)) {
        const msg = (err.response?.data as { message?: string } | undefined)?.message;
        setError(msg || 'Failed to load equipment inventory.');
      } else {
        setError(
          err instanceof Error ? err.message : 'Failed to load equipment inventory.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, statusFilter, categoryFilter, page]);

  useEffect(() => {
    fetchSummaryCounts();
  }, [fetchSummaryCounts]);

  useEffect(() => {
    fetchEquipment();
  }, [fetchEquipment]);

  const handleOpenDialog = () => {
    setEditingEquipment(null);
    setSubmitError(null);
    reset({
      name: '',
      categoryId: categories[0] ? String(categories[0].id) : '',
      manufacturer: '',
      model: '',
      serialNumber: '',
      location: '',
      purchaseDate: new Date().toISOString().slice(0, 10),
      warrantyExpiry: '',
      notes: '',
    });
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (item: ApiEquipment) => {
    setEditingEquipment(item);
    setSubmitError(null);
    const matchedCat = categories.find((c) => c.name === item.category);
    reset({
      name: item.name,
      categoryId: matchedCat ? String(matchedCat.id) : (categories[0] ? String(categories[0].id) : ''),
      manufacturer: item.brand || '',
      model: item.model || '',
      serialNumber: item.serialNumber || '',
      location: item.location || '',
      purchaseDate: item.purchaseDate || new Date().toISOString().slice(0, 10),
      warrantyExpiry: item.warrantyExpiry || '',
      notes: item.notes || '',
    });
    setIsDialogOpen(true);
  };

  const onSubmit = async (values: RegisterEquipmentFormValues) => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      if (editingEquipment) {
        await equipmentService.update(editingEquipment.id, {
          name: values.name.trim(),
          equipment_category_id: Number(values.categoryId),
          manufacturer: values.manufacturer.trim(),
          model: values.model.trim(),
          serial_number: values.serialNumber.trim(),
          location: values.location.trim(),
          purchase_date: values.purchaseDate,
          warranty_expiry: values.warrantyExpiry || null,
          notes: values.notes?.trim() || null,
        });
      } else {
        await equipmentService.create({
          name: values.name.trim(),
          equipment_category_id: Number(values.categoryId),
          manufacturer: values.manufacturer.trim(),
          model: values.model.trim(),
          serial_number: values.serialNumber.trim(),
          location: values.location.trim(),
          status: 'available',
          calibration_status: 'valid',
          purchase_date: values.purchaseDate,
          warranty_expiry: values.warrantyExpiry || undefined,
          notes: values.notes?.trim() || undefined,
        });
      }
      setIsDialogOpen(false);
      setEditingEquipment(null);
      reset();
      await Promise.all([fetchSummaryCounts(), fetchEquipment()]);
    } catch (err) {
      if (isAxiosError(err)) {
        const resp = err.response?.data as
          | { message?: string; errors?: Record<string, string[]> }
          | undefined;
        const firstErr = resp?.errors ? Object.values(resp.errors).flat()[0] : undefined;
        setSubmitError(firstErr || resp?.message || 'Failed to save equipment.');
      } else {
        setSubmitError('Failed to save equipment.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setError(null);
    try {
      await equipmentService.delete(deleteTarget.id);
      setDeleteTarget(null);
      await Promise.all([fetchSummaryCounts(), fetchEquipment()]);
    } catch (err) {
      if (isAxiosError(err)) {
        const msg = (err.response?.data as { message?: string } | undefined)?.message;
        setError(msg || 'Failed to delete equipment.');
      } else {
        setError('Failed to delete equipment.');
      }
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const summaryCards = [
    {
      label: 'Total Equipment',
      value: summaryCounts.total,
      icon: Wrench,
      iconBg: 'bg-slate-100 text-slate-700',
      valueColor: 'text-gray-900',
      borderAccent: 'border-l-slate-500',
    },
    {
      label: 'Operational',
      value: summaryCounts.operational,
      icon: CheckCircle2,
      iconBg: 'bg-green-100 text-green-700',
      valueColor: 'text-green-700',
      borderAccent: 'border-l-green-500',
    },
    {
      label: 'Needs Calibration',
      value: summaryCounts.needsCalibration,
      icon: Clock,
      iconBg: 'bg-orange-100 text-orange-700',
      valueColor: 'text-orange-700',
      borderAccent: 'border-l-orange-500',
    },
    {
      label: 'Under Maintenance',
      value: summaryCounts.underMaintenance,
      icon: AlertTriangle,
      iconBg: 'bg-yellow-100 text-yellow-700',
      valueColor: 'text-yellow-700',
      borderAccent: 'border-l-yellow-500',
    },
    {
      label: 'Out of Service',
      value: summaryCounts.outOfService,
      icon: XCircle,
      iconBg: 'bg-red-100 text-red-700',
      valueColor: 'text-red-700',
      borderAccent: 'border-l-red-500',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Equipment Inventory"
        description="Manage laboratory instruments, calibration readiness, and operational availability."
        actions={
          hasPermission('equipment.manage') ? (
            <Button onClick={handleOpenDialog}>
              <Plus className="mr-2 h-4 w-4" />
              Register Equipment
            </Button>
          ) : undefined
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label} className={`border-l-4 ${card.borderAccent}`}>
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    {card.label}
                  </p>
                  <p className={`mt-1 text-2xl font-bold ${card.valueColor}`}>
                    {card.value}
                  </p>
                </div>
                <div className={`rounded-lg p-2.5 ${card.iconBg}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Filters & Table */}
      <Card>
        <CardContent className="p-6 space-y-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative w-full md:max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search code, name, manufacturer, location..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Select
                value={statusFilter}
                onValueChange={(value) => {
                  setStatusFilter(value);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  {EQUIPMENT_STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={categoryFilter}
                onValueChange={(value) => {
                  setCategoryFilter(value);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Filter by category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={String(category.id)}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Equipment Code</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Manufacturer / Model</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Calibration Status</TableHead>
                  <TableHead>Next Calibration Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-40 text-center">
                      <div className="flex items-center justify-center gap-2 text-muted-foreground">
                        <Loader2 className="h-5 w-5 animate-spin" />
                        <span>Loading equipment inventory...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : equipmentList.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-40 text-center">
                      <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                        <Wrench className="h-8 w-8 opacity-40" />
                        <p className="text-sm font-medium">No equipment found</p>
                        <p className="text-xs">
                          Try adjusting your search or filter criteria, or register new equipment.
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  equipmentList.map((item) => {
                    const manufacturerModel = [item.brand, item.model]
                      .filter(Boolean)
                      .join(' / ');

                    return (
                      <TableRow key={item.id}>
                        <TableCell className="font-mono font-medium whitespace-nowrap">
                          <Link
                            to={`/equipment/${item.id}`}
                            className="text-primary hover:underline"
                          >
                            {item.equipmentCode}
                          </Link>
                        </TableCell>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell>{item.category || '—'}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {manufacturerModel || '—'}
                        </TableCell>
                        <TableCell>{item.location || '—'}</TableCell>
                        <TableCell>
                          <StatusBadge status={item.operationalStatus} />
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={item.calibrationStatus} />
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">
                          {item.nextCalibrationDueDate
                            ? formatDate(item.nextCalibrationDueDate)
                            : '—'}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="icon" asChild title="View Details">
                              <Link to={`/equipment/${item.id}`}>
                                <Eye className="h-4 w-4" />
                              </Link>
                            </Button>
                            {hasPermission('equipment.manage') && (
                              <Button
                                variant="ghost"
                                size="icon"
                                title="Edit Equipment"
                                onClick={() => handleOpenEdit(item)}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                            )}
                            {hasPermission('equipment.delete') && (
                              <Button
                                variant="ghost"
                                size="icon"
                                title="Delete Equipment"
                                className="text-destructive hover:text-destructive"
                                onClick={() => setDeleteTarget(item)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-sm text-muted-foreground">
              Showing{' '}
              <span className="font-medium text-foreground">
                {equipmentList.length === 0 ? 0 : (page - 1) * PER_PAGE + 1}
              </span>{' '}
              to{' '}
              <span className="font-medium text-foreground">
                {(page - 1) * PER_PAGE + equipmentList.length}
              </span>{' '}
              of{' '}
              <span className="font-medium text-foreground">{totalRecords}</span>{' '}
              items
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

      {/* Register Equipment Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingEquipment
                ? `Edit Equipment (${editingEquipment.equipmentCode})`
                : 'Register New Equipment'}
            </DialogTitle>
            <DialogDescription>
              {editingEquipment
                ? 'Update laboratory instrument details and specifications.'
                : 'Add a new laboratory instrument or device to the equipment inventory.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {submitError && (
              <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {submitError}
              </div>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="name">
                  Equipment Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="name"
                  placeholder="e.g., HPLC System Agilent 1260"
                  {...register('name')}
                />
                {errors.name && (
                  <p className="text-xs text-destructive">{errors.name.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="categoryId">
                  Category <span className="text-destructive">*</span>
                </Label>
                <Controller
                  name="categoryId"
                  control={control}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="categoryId">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((category) => (
                          <SelectItem key={category.id} value={String(category.id)}>
                            {category.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.categoryId && (
                  <p className="text-xs text-destructive">{errors.categoryId.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="location">
                  Location <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="location"
                  placeholder="e.g., Chemistry Lab A"
                  {...register('location')}
                />
                {errors.location && (
                  <p className="text-xs text-destructive">{errors.location.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="manufacturer">
                  Manufacturer <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="manufacturer"
                  placeholder="e.g., Agilent Technologies"
                  {...register('manufacturer')}
                />
                {errors.manufacturer && (
                  <p className="text-xs text-destructive">{errors.manufacturer.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="model">
                  Model <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="model"
                  placeholder="e.g., 1260 Infinity II"
                  {...register('model')}
                />
                {errors.model && (
                  <p className="text-xs text-destructive">{errors.model.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="serialNumber">
                  Serial Number <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="serialNumber"
                  placeholder="e.g., SN-AG-2024001"
                  {...register('serialNumber')}
                />
                {errors.serialNumber && (
                  <p className="text-xs text-destructive">{errors.serialNumber.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="purchaseDate">Purchase Date</Label>
                <Input id="purchaseDate" type="date" {...register('purchaseDate')} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="warrantyExpiry">Warranty Expiry</Label>
                <Input
                  id="warrantyExpiry"
                  type="date"
                  {...register('warrantyExpiry')}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  rows={3}
                  placeholder="Additional specifications, calibration requirements, or handling notes..."
                  {...register('notes')}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingEquipment ? 'Save Changes' : 'Register Equipment'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Equipment"
        description={`Are you sure you want to delete ${deleteTarget?.name} (${deleteTarget?.equipmentCode})?`}
        variant="destructive"
        onConfirm={handleConfirmDelete}
        loading={isDeleting}
      />
    </div>
  );
}
