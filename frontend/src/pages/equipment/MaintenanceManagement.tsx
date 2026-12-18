import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Plus } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import type { Equipment, MaintenanceRecord } from '@/types';

export default function MaintenanceManagement() {
  const { hasPermission } = useRole();
  const canManage = hasPermission('equipment.manage');

  const [records, setRecords] = useState<MaintenanceRecord[]>([]);
  const [equipmentList, setEquipmentList] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('all');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const [equipmentId, setEquipmentId] = useState('');
  const [maintenanceType, setMaintenanceType] = useState<
    'preventive' | 'corrective' | 'emergency'
  >('preventive');
  const [description, setDescription] = useState('');
  const [performedBy, setPerformedBy] = useState('');
  const [performedAt, setPerformedAt] = useState(today);
  const [cost, setCost] = useState('');
  const [status, setStatus] = useState<'scheduled' | 'in_progress' | 'completed'>(
    'completed'
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [maintData, eqRes] = await Promise.all([
        equipmentService.getMaintenance(),
        equipmentService.getAll({ page: 1, perPage: 200 }).catch(() => null),
      ]);
      setRecords(maintData);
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
    setMaintenanceType('preventive');
    setDescription('');
    setPerformedBy('');
    setPerformedAt(today);
    setCost('');
    setStatus('completed');
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!equipmentId || !description.trim() || !performedBy.trim()) {
      setFormError('Equipment, description, and performed by are required.');
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await equipmentService.createMaintenance({
        equipmentId,
        maintenanceType,
        description: description.trim(),
        performedBy: performedBy.trim(),
        performedAt: performedAt || undefined,
        cost: cost ? Number(cost) : undefined,
        status,
      });
      setDialogOpen(false);
      await loadData();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to save maintenance record.'
      );
    } finally {
      setSubmitting(false);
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
          canManage ? (
            <Button onClick={handleOpenDialog} className="bg-teal-600 hover:bg-teal-700 text-white">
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

          {loading ? (
            <div className="py-10 text-center text-muted-foreground">Loading maintenance records...</div>
          ) : (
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
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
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
                      <TableCell>{formatDate(m.performedAt)}</TableCell>
                      <TableCell>
                        {m.cost ? `Rp ${m.cost.toLocaleString('id-ID')}` : '—'}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={m.status} />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Record Maintenance</DialogTitle>
            <DialogDescription>
              Log preventive, corrective, or emergency maintenance for laboratory equipment.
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
                <Label>Maintenance Type *</Label>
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
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Performed By *</Label>
                <Input
                  placeholder="e.g. Internal Engineering / Vendor"
                  value={performedBy}
                  onChange={(e) => setPerformedBy(e.target.value)}
                  required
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
                min={0}
                placeholder="Optional cost in IDR"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Description *</Label>
              <Textarea
                rows={3}
                placeholder="Describe the maintenance work performed..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="bg-teal-600 hover:bg-teal-700 text-white">
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Maintenance
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
