import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { FileText, Pencil, Plus, Trash2 } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import ConfirmDialog from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import equipmentService, {
  type ApiEquipment,
  type ApiMaintenanceRecord,
} from '@/services/equipmentService';
import { useRole } from '@/contexts/RoleContext';
import { formatDate } from '@/utils/helpers';

export default function MaintenanceManagement() {
  const { hasPermission } = useRole();
  const [records, setRecords] = useState<ApiMaintenanceRecord[]>([]);
  const [equipmentList, setEquipmentList] = useState<ApiEquipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState('all');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<ApiMaintenanceRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [equipmentId, setEquipmentId] = useState('');
  const [maintenanceType, setMaintenanceType] = useState<'preventive' | 'corrective' | 'emergency'>('preventive');
  const [description, setDescription] = useState('');
  const [performedBy, setPerformedBy] = useState('');
  const [performedAt, setPerformedAt] = useState(new Date().toISOString().slice(0, 10));
  const [cost, setCost] = useState('');
  const [status, setStatus] = useState<'scheduled' | 'in_progress' | 'completed'>('completed');
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<ApiMaintenanceRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [maintRes, eqRes] = await Promise.all([
        equipmentService.getMaintenance({ per_page: 100 }),
        equipmentService.getAll({ per_page: 100 }),
      ]);
      setRecords(maintRes.data.data);
      setEquipmentList(eqRes.data.data);
    } catch (err) {
      if (isAxiosError(err)) {
        const msg = (err.response?.data as { message?: string } | undefined)?.message;
        setError(msg || 'Failed to load maintenance records.');
      } else {
        setError('Failed to load maintenance records.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateDialog = () => {
    setEditingRecord(null);
    setSubmitError(null);
    setEquipmentId('');
    setMaintenanceType('preventive');
    setDescription('');
    setPerformedBy('');
    setPerformedAt(new Date().toISOString().slice(0, 10));
    setCost('');
    setStatus('completed');
    setPdfFile(null);
    setDialogOpen(true);
  };

  const openEditDialog = (rec: ApiMaintenanceRecord) => {
    setEditingRecord(rec);
    setSubmitError(null);
    setEquipmentId(rec.equipmentId);
    setMaintenanceType(rec.maintenanceType);
    setDescription(rec.description);
    setPerformedBy(rec.performedBy);
    setPerformedAt(rec.performedAt || new Date().toISOString().slice(0, 10));
    setCost(rec.cost !== null && rec.cost !== undefined ? String(rec.cost) : '');
    setStatus(rec.status);
    setPdfFile(null);
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!equipmentId || !description.trim() || !performedBy.trim()) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const formData = new FormData();
      formData.append('equipment_id', equipmentId);
      formData.append('maintenance_type', maintenanceType);
      formData.append('description', description.trim());
      formData.append('performed_by', performedBy.trim());
      if (performedAt) formData.append('performed_at', performedAt);
      if (cost) formData.append('cost', cost);
      formData.append('status', status);
      if (pdfFile) formData.append('attachment', pdfFile);

      if (editingRecord) {
        await equipmentService.updateMaintenance(editingRecord.id, formData);
      } else {
        await equipmentService.createMaintenance(formData);
      }

      setDialogOpen(false);
      setEditingRecord(null);
      setPdfFile(null);
      await loadData();
    } catch (err) {
      if (isAxiosError(err)) {
        const resp = err.response?.data as
          | { message?: string; errors?: Record<string, string[]> }
          | undefined;
        const firstErr = resp?.errors ? Object.values(resp.errors).flat()[0] : undefined;
        setSubmitError(firstErr || resp?.message || 'Failed to save maintenance record.');
      } else {
        setSubmitError('Failed to save maintenance record.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await equipmentService.deleteMaintenance(deleteTarget.id);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      if (isAxiosError(err)) {
        const msg = (err.response?.data as { message?: string } | undefined)?.message;
        setError(msg || 'Failed to delete maintenance record.');
      }
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const filtered =
    tab === 'all' ? records : records.filter((r) => r.status === tab);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Maintenance Management"
        description="Track preventive, corrective, and emergency laboratory equipment maintenance"
        actions={
          hasPermission('equipment.manage') ? (
            <Button onClick={openCreateDialog}>
              <Plus className="mr-2 h-4 w-4" /> Record Maintenance
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardContent className="pt-6">
          <div className="mb-4">
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList>
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="scheduled">Scheduled</TabsTrigger>
                <TabsTrigger value="in_progress">In Progress</TabsTrigger>
                <TabsTrigger value="completed">Completed</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {error && (
            <div className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-10 text-center text-muted-foreground">Loading maintenance records...</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Equipment Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Performed By</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Cost (IDR)</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>PDF</TableHead>
                    {(hasPermission('equipment.manage') || hasPermission('equipment.delete')) && (
                      <TableHead className="text-right">Actions</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="py-8 text-center text-muted-foreground">
                        No maintenance records found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filtered.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell className="font-medium">
                          <Link to={`/equipment/${m.equipmentId}`} className="text-navy-700 hover:underline">
                            {m.equipmentName}
                          </Link>
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={m.maintenanceType} />
                        </TableCell>
                        <TableCell className="max-w-xs">{m.description}</TableCell>
                        <TableCell>{m.performedBy}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          {m.performedAt ? formatDate(m.performedAt) : '—'}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {m.cost ? `Rp ${m.cost.toLocaleString('id-ID')}` : '—'}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={m.status} />
                        </TableCell>
                        <TableCell>
                          {m.attachment ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                equipmentService.openMaintenancePdf(m.id, m.attachment?.fileName)
                              }
                            >
                              <FileText className="mr-1 h-4 w-4 text-red-600" />
                              PDF
                            </Button>
                          ) : (
                            '—'
                          )}
                        </TableCell>
                        {(hasPermission('equipment.manage') || hasPermission('equipment.delete')) && (
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              {hasPermission('equipment.manage') && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  title="Edit Maintenance"
                                  onClick={() => openEditDialog(m)}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                              )}
                              {hasPermission('equipment.delete') && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  title="Delete Maintenance"
                                  className="text-destructive hover:text-destructive"
                                  onClick={() => setDeleteTarget(m)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingRecord ? 'Edit Maintenance Record' : 'Record Maintenance'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            {submitError && (
              <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {submitError}
              </div>
            )}
            <div className="space-y-1.5">
              <Label>Equipment *</Label>
              <Select value={equipmentId} onValueChange={setEquipmentId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select equipment" />
                </SelectTrigger>
                <SelectContent>
                  {equipmentList.map((eq) => (
                    <SelectItem key={eq.id} value={eq.id}>
                      {eq.name} ({eq.equipmentCode})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Type *</Label>
                <Select
                  value={maintenanceType}
                  onValueChange={(v) =>
                    setMaintenanceType(v as 'preventive' | 'corrective' | 'emergency')
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="preventive">Preventive</SelectItem>
                    <SelectItem value="corrective">Corrective</SelectItem>
                    <SelectItem value="emergency">Emergency</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Status *</Label>
                <Select
                  value={status}
                  onValueChange={(v) =>
                    setStatus(v as 'scheduled' | 'in_progress' | 'completed')
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Description *</Label>
              <Textarea
                required
                rows={2}
                placeholder="Describe maintenance activity..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Performed By *</Label>
                <Input
                  required
                  placeholder="e.g., Internal Lab Tech"
                  value={performedBy}
                  onChange={(e) => setPerformedBy(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Date</Label>
                <Input
                  type="date"
                  value={performedAt}
                  onChange={(e) => setPerformedAt(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Cost (IDR)</Label>
              <Input
                type="number"
                min="0"
                placeholder="e.g., 500000"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="maintPdf">Maintenance Report PDF (Optional, max 5MB)</Label>
              <Input
                id="maintPdf"
                type="file"
                accept="application/pdf"
                onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)}
              />
              {editingRecord?.attachment && !pdfFile && (
                <p className="text-xs text-muted-foreground">
                  Current file: {editingRecord.attachment.fileName}
                </p>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Record'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Maintenance Record"
        description={`Are you sure you want to delete maintenance record for ${deleteTarget?.equipmentName}?`}
        variant="destructive"
        onConfirm={handleDelete}
        loading={deleting}
      />
    </div>
  );
}
