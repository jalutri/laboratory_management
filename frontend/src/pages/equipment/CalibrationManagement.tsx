import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Plus, Search } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { useRole } from '@/contexts/RoleContext';
import equipmentService from '@/services/equipmentService';
import { formatDate } from '@/utils/helpers';
import type { CalibrationRecord, Equipment } from '@/types';

function daysUntil(dateStr: string): number {
  const target = new Date(dateStr).getTime();
  const now = new Date().getTime();
  return Math.ceil((target - now) / (1000 * 60 * 60 * 24));
}

export default function CalibrationManagement() {
  const { hasPermission } = useRole();
  const canManage = hasPermission('equipment.manage');

  const [records, setRecords] = useState<CalibrationRecord[]>([]);
  const [equipmentList, setEquipmentList] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const nextYear = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const [equipmentId, setEquipmentId] = useState('');
  const [calibrationDate, setCalibrationDate] = useState(today);
  const [nextDueDate, setNextDueDate] = useState(nextYear);
  const [performedBy, setPerformedBy] = useState('');
  const [certificateNumber, setCertificateNumber] = useState('');
  const [result, setResult] = useState<'pass' | 'fail' | 'conditional'>('pass');
  const [notes, setNotes] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [calData, eqRes] = await Promise.all([
        equipmentService.getCalibrations(),
        equipmentService.getAll({ page: 1, perPage: 200 }).catch(() => null),
      ]);
      const sorted = [...calData].sort(
        (a, b) => new Date(a.nextDueDate).getTime() - new Date(b.nextDueDate).getTime()
      );
      setRecords(sorted);
      if (eqRes) {
        setEquipmentList(eqRes.data);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpenDialog = () => {
    setFormError(null);
    setEquipmentId(equipmentList[0]?.id ?? '');
    setCalibrationDate(today);
    setNextDueDate(nextYear);
    setPerformedBy('');
    setCertificateNumber('');
    setResult('pass');
    setNotes('');
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!equipmentId || !calibrationDate || !nextDueDate || !performedBy.trim()) {
      setFormError('Equipment, calibration dates, and performed by are required.');
      return;
    }
    if (new Date(nextDueDate) <= new Date(calibrationDate)) {
      setFormError('Next due date must be after calibration date.');
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await equipmentService.createCalibration({
        equipmentId,
        calibrationDate,
        nextDueDate,
        performedBy: performedBy.trim(),
        certificateNumber: certificateNumber.trim() || undefined,
        result,
        notes: notes.trim() || undefined,
      });
      setDialogOpen(false);
      await loadData();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to save calibration record.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = records.filter(
    (r) =>
      r.equipmentName.toLowerCase().includes(search.toLowerCase()) ||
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
          canManage ? (
            <Button onClick={handleOpenDialog} className="bg-teal-600 hover:bg-teal-700 text-white">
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

          {loading ? (
            <div className="py-10 text-center text-muted-foreground">Loading calibration schedule...</div>
          ) : (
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
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((r) => {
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
                          {r.equipmentName}
                        </Link>
                      </TableCell>
                      <TableCell>{r.certificateNumber || '—'}</TableCell>
                      <TableCell>{formatDate(r.calibrationDate)}</TableCell>
                      <TableCell>{formatDate(r.nextDueDate)}</TableCell>
                      <TableCell className={days < 0 ? 'font-semibold text-red-600' : ''}>
                        {days < 0 ? `${Math.abs(days)} days overdue` : `${days} days`}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={r.result} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={r.status} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Record Calibration</DialogTitle>
            <DialogDescription>
              Log calibration certificate and automatically update equipment due date.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                {formError}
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
                      {eq.equipmentCode} — {eq.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Calibration Date *</Label>
                <Input
                  type="date"
                  value={calibrationDate}
                  onChange={(e) => setCalibrationDate(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Next Due Date *</Label>
                <Input
                  type="date"
                  value={nextDueDate}
                  onChange={(e) => setNextDueDate(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Performed By *</Label>
                <Input
                  placeholder="e.g. KAN / Internal Lab"
                  value={performedBy}
                  onChange={(e) => setPerformedBy(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Certificate Number</Label>
                <Input
                  placeholder="e.g. CAL-2026-001"
                  value={certificateNumber}
                  onChange={(e) => setCertificateNumber(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Result *</Label>
              <Select
                value={result}
                onValueChange={(v) => setResult(v as 'pass' | 'fail' | 'conditional')}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pass">Pass (Valid)</SelectItem>
                  <SelectItem value="conditional">Conditional</SelectItem>
                  <SelectItem value="fail">Fail (Out of Tolerance)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Textarea
                rows={2}
                placeholder="Optional calibration remarks..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="bg-teal-600 hover:bg-teal-700 text-white">
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Calibration
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
