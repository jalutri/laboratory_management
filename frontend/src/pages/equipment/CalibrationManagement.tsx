import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { FileText, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import ConfirmDialog from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
  type ApiCalibrationRecord,
  type ApiEquipment,
} from '@/services/equipmentService';
import { useRole } from '@/contexts/RoleContext';
import { formatDate } from '@/utils/helpers';

function daysUntil(dateStr: string): number {
  const target = new Date(dateStr).getTime();
  const now = new Date().getTime();
  return Math.ceil((target - now) / (1000 * 60 * 60 * 24));
}

export default function CalibrationManagement() {
  const { hasPermission } = useRole();
  const [records, setRecords] = useState<ApiCalibrationRecord[]>([]);
  const [equipmentList, setEquipmentList] = useState<ApiEquipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<ApiCalibrationRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [equipmentId, setEquipmentId] = useState('');
  const [calibrationDate, setCalibrationDate] = useState(new Date().toISOString().slice(0, 10));
  const [nextDueDate, setNextDueDate] = useState('');
  const [performedBy, setPerformedBy] = useState('');
  const [certificateNumber, setCertificateNumber] = useState('');
  const [result, setResult] = useState<'pass' | 'fail' | 'conditional'>('pass');
  const [notes, setNotes] = useState('');
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<ApiCalibrationRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [calRes, eqRes] = await Promise.all([
        equipmentService.getCalibrations({ per_page: 100 }),
        equipmentService.getAll({ per_page: 100 }),
      ]);
      const sorted = [...calRes.data.data].sort(
        (a, b) => new Date(a.nextDueDate).getTime() - new Date(b.nextDueDate).getTime()
      );
      setRecords(sorted);
      setEquipmentList(eqRes.data.data);
    } catch (err) {
      if (isAxiosError(err)) {
        const msg = (err.response?.data as { message?: string } | undefined)?.message;
        setError(msg || 'Failed to load calibration records.');
      } else {
        setError('Failed to load calibration records.');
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
    setCalibrationDate(new Date().toISOString().slice(0, 10));
    setNextDueDate('');
    setPerformedBy('');
    setCertificateNumber('');
    setResult('pass');
    setNotes('');
    setPdfFile(null);
    setDialogOpen(true);
  };

  const openEditDialog = (rec: ApiCalibrationRecord) => {
    setEditingRecord(rec);
    setSubmitError(null);
    setEquipmentId(rec.equipmentId);
    setCalibrationDate(rec.calibrationDate);
    setNextDueDate(rec.nextDueDate);
    setPerformedBy(rec.performedBy);
    setCertificateNumber(rec.certificateNumber || '');
    setResult(rec.result);
    setNotes(rec.notes || '');
    setPdfFile(null);
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!equipmentId || !calibrationDate || !nextDueDate || !performedBy.trim()) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const formData = new FormData();
      formData.append('equipment_id', equipmentId);
      formData.append('calibration_date', calibrationDate);
      formData.append('next_due_date', nextDueDate);
      formData.append('performed_by', performedBy.trim());
      if (certificateNumber.trim()) formData.append('certificate_number', certificateNumber.trim());
      formData.append('result', result);
      if (notes.trim()) formData.append('notes', notes.trim());
      if (pdfFile) formData.append('attachment', pdfFile);

      if (editingRecord) {
        await equipmentService.updateCalibration(editingRecord.id, formData);
      } else {
        await equipmentService.createCalibration(formData);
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
        setSubmitError(firstErr || resp?.message || 'Failed to save calibration record.');
      } else {
        setSubmitError('Failed to save calibration record.');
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
      await equipmentService.deleteCalibration(deleteTarget.id);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      if (isAxiosError(err)) {
        const msg = (err.response?.data as { message?: string } | undefined)?.message;
        setError(msg || 'Failed to delete calibration record.');
      }
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const filtered = records.filter(
    (r) =>
      (r.equipmentName || '').toLowerCase().includes(search.toLowerCase()) ||
      (r.certificateNumber || '').toLowerCase().includes(search.toLowerCase())
  );

  const overdueCount = records.filter((r) => r.status === 'overdue' || r.status === 'expired').length;
  const dueSoonCount = records.filter((r) => r.status === 'due_soon').length;
  const validCount = records.filter((r) => r.status === 'valid').length;
  const dueThisWeek = records.filter((r) => {
    const d = daysUntil(r.nextDueDate);
    return d >= 0 && d <= 7;
  }).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Calibration Management"
        description="Monitor calibration schedules, certificates, and upcoming due dates"
        actions={
          hasPermission('equipment.manage') ? (
            <Button onClick={openCreateDialog}>
              <Plus className="mr-2 h-4 w-4" /> Record Calibration
            </Button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Due This Week</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{dueThisWeek}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Due Soon</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{dueSoonCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Overdue / Expired</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{overdueCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Up to Date</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{validCount}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="mb-4 relative max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search equipment or certificate #..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {error && (
            <div className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-10 text-center text-muted-foreground">Loading calibration schedule...</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Equipment Name</TableHead>
                    <TableHead>Certificate #</TableHead>
                    <TableHead>Last Calibration</TableHead>
                    <TableHead>Next Due Date</TableHead>
                    <TableHead>Days Until Due</TableHead>
                    <TableHead>Result</TableHead>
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
                        No calibration records found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filtered.map((r) => {
                      const days = daysUntil(r.nextDueDate);
                      const rowBg =
                        r.status === 'overdue' || r.status === 'expired'
                          ? 'bg-red-50/60'
                          : r.status === 'due_soon'
                            ? 'bg-yellow-50/60'
                            : '';
                      return (
                        <TableRow key={r.id} className={rowBg}>
                          <TableCell className="font-medium">
                            <Link to={`/equipment/${r.equipmentId}`} className="text-navy-700 hover:underline">
                              {r.equipmentName || '—'}
                            </Link>
                          </TableCell>
                          <TableCell>{r.certificateNumber || '—'}</TableCell>
                          <TableCell className="whitespace-nowrap">{formatDate(r.calibrationDate)}</TableCell>
                          <TableCell className="whitespace-nowrap">{formatDate(r.nextDueDate)}</TableCell>
                          <TableCell className={days < 0 ? 'font-semibold text-red-600' : ''}>
                            {days < 0 ? `${Math.abs(days)} days overdue` : `${days} days`}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={r.result} />
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={r.status} />
                          </TableCell>
                          <TableCell>
                            {r.attachment ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  equipmentService.openCalibrationPdf(r.id, r.attachment?.fileName)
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
                                    title="Edit Calibration"
                                    onClick={() => openEditDialog(r)}
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </Button>
                                )}
                                {hasPermission('equipment.delete') && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    title="Delete Calibration"
                                    className="text-destructive hover:text-destructive"
                                    onClick={() => setDeleteTarget(r)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          )}
                        </TableRow>
                      );
                    })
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
              {editingRecord ? 'Edit Calibration Record' : 'Record Calibration'}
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
                <Label>Calibration Date *</Label>
                <Input
                  type="date"
                  required
                  value={calibrationDate}
                  onChange={(e) => setCalibrationDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Next Due Date *</Label>
                <Input
                  type="date"
                  required
                  value={nextDueDate}
                  onChange={(e) => setNextDueDate(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Performed By *</Label>
                <Input
                  required
                  placeholder="e.g., PT Kalibrasi Nusantara"
                  value={performedBy}
                  onChange={(e) => setPerformedBy(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Certificate #</Label>
                <Input
                  placeholder="e.g., CAL-2026-001"
                  value={certificateNumber}
                  onChange={(e) => setCertificateNumber(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Result *</Label>
              <Select value={result} onValueChange={(v) => setResult(v as 'pass' | 'fail' | 'conditional')}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pass">Pass</SelectItem>
                  <SelectItem value="conditional">Conditional</SelectItem>
                  <SelectItem value="fail">Fail</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="calPdf">Certificate PDF (Optional, max 5MB)</Label>
              <Input
                id="calPdf"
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
            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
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
        title="Delete Calibration Record"
        description={`Are you sure you want to delete calibration record for ${deleteTarget?.equipmentName}?`}
        variant="destructive"
        onConfirm={handleDelete}
        loading={deleting}
      />
    </div>
  );
}
