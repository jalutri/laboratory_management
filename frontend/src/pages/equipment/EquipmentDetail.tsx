import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { ArrowLeft, Calendar, Wrench, Activity, FileText, Pencil, Trash2 } from 'lucide-react';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  type ApiEquipmentOperationalStatus,
  type ApiEquipmentUsageRecord,
  type ApiMaintenanceRecord,
} from '@/services/equipmentService';
import { useRole } from '@/contexts/RoleContext';
import { formatDate, formatDateTime } from '@/utils/helpers';

export default function EquipmentDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { hasPermission } = useRole();
  const [equipment, setEquipment] = useState<ApiEquipment | null>(null);
  const [calibrations, setCalibrations] = useState<ApiCalibrationRecord[]>([]);
  const [maintenance, setMaintenance] = useState<ApiMaintenanceRecord[]>([]);
  const [usageLogs, setUsageLogs] = useState<ApiEquipmentUsageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editName, setEditName] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editStatus, setEditStatus] = useState<ApiEquipmentOperationalStatus>('available');
  const [editNotes, setEditNotes] = useState('');

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      equipmentService.getById(id),
      equipmentService.getCalibrations({ equipment_id: Number(id), per_page: 50 }),
      equipmentService.getMaintenance({ equipment_id: Number(id), per_page: 50 }),
      equipmentService.getUsageHistory(id).catch(() => null),
    ])
      .then(([eqRes, calRes, maintRes, usageRes]) => {
        const eq = eqRes.data.data;
        setEquipment(eq);
        setEditName(eq.name);
        setEditLocation(eq.location || '');
        setEditStatus(eq.operationalStatus);
        setEditNotes(eq.notes || '');
        setCalibrations(calRes.data.data);
        setMaintenance(maintRes.data.data);
        setUsageLogs(usageRes?.data?.data ?? []);
      })
      .catch(() => setEquipment(null))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSaveEdit = async () => {
    if (!equipment) return;
    setSaving(true);
    setActionError(null);
    try {
      const res = await equipmentService.update(equipment.id, {
        name: editName.trim(),
        location: editLocation.trim(),
        status: editStatus,
        notes: editNotes.trim() || null,
      });
      setEquipment(res.data.data);
      setEditOpen(false);
    } catch (err) {
      if (isAxiosError(err)) {
        const msg = (err.response?.data as { message?: string } | undefined)?.message;
        setActionError(msg || 'Failed to update equipment.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!equipment) return;
    setDeleting(true);
    setActionError(null);
    try {
      await equipmentService.delete(equipment.id);
      navigate('/equipment');
    } catch (err) {
      if (isAxiosError(err)) {
        const msg = (err.response?.data as { message?: string } | undefined)?.message;
        setActionError(msg || 'Failed to delete equipment.');
      }
      setDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-muted-foreground">Loading equipment details...</div>;
  }

  if (!equipment) {
    return (
      <div className="space-y-4">
        <PageHeader title="Equipment Not Found" />
        <Button variant="outline" asChild>
          <Link to="/equipment">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Inventory
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${equipment.name} (${equipment.equipmentCode})`}
        description={`${equipment.brand || '—'} — ${equipment.model || '—'}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {hasPermission('equipment.manage') && (
              <Button variant="outline" onClick={() => setEditOpen(true)}>
                <Pencil className="mr-2 h-4 w-4" /> Edit
              </Button>
            )}
            {hasPermission('equipment.delete') && (
              <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="mr-2 h-4 w-4" /> Delete
              </Button>
            )}
            <Button variant="outline" asChild>
              <Link to="/equipment">
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to Inventory
              </Link>
            </Button>
          </div>
        }
      />

      {actionError && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {actionError}
        </div>
      )}

      <Tabs defaultValue="details">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="calibration">Calibration History ({calibrations.length})</TabsTrigger>
          <TabsTrigger value="maintenance">Maintenance History ({maintenance.length})</TabsTrigger>
          <TabsTrigger value="usage">Usage Log ({usageLogs.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Equipment Specifications & Status</CardTitle>
              <div className="flex items-center gap-2">
                <StatusBadge status={equipment.operationalStatus} />
                <StatusBadge status={equipment.calibrationStatus} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Equipment Code</span>
                    <span className="font-medium">{equipment.equipmentCode}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Name</span>
                    <span className="font-medium">{equipment.name}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Category</span>
                    <span className="font-medium">{equipment.category || '—'}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Manufacturer</span>
                    <span className="font-medium">{equipment.brand || '—'}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Model</span>
                    <span className="font-medium">{equipment.model || '—'}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Serial Number</span>
                    <span className="font-medium">{equipment.serialNumber || '—'}</span>
                  </div>
                </div>

                <div className="space-y-3 text-sm">
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Location</span>
                    <span className="font-medium">{equipment.location || '—'}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Last Calibration</span>
                    <span className="font-medium">
                      {equipment.lastCalibrationDate ? formatDate(equipment.lastCalibrationDate) : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Next Calibration Due</span>
                    <span className="font-medium">
                      {equipment.nextCalibrationDueDate ? formatDate(equipment.nextCalibrationDueDate) : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Purchase Date</span>
                    <span className="font-medium">
                      {equipment.purchaseDate ? formatDate(equipment.purchaseDate) : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Warranty Expiry</span>
                    <span className="font-medium">
                      {equipment.warrantyExpiry ? formatDate(equipment.warrantyExpiry) : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Notes</span>
                    <span className="font-medium">{equipment.notes || '—'}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="calibration" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-teal-600" />
                Calibration Records
              </CardTitle>
            </CardHeader>
            <CardContent>
              {calibrations.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No calibration records found for this equipment.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Calibration Date</TableHead>
                      <TableHead>Certificate #</TableHead>
                      <TableHead>Performed By</TableHead>
                      <TableHead>Next Due Date</TableHead>
                      <TableHead>Result</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>PDF</TableHead>
                      <TableHead>Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {calibrations.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell>{formatDate(c.calibrationDate)}</TableCell>
                        <TableCell className="font-medium">{c.certificateNumber || '—'}</TableCell>
                        <TableCell>{c.performedBy}</TableCell>
                        <TableCell>{formatDate(c.nextDueDate)}</TableCell>
                        <TableCell>
                          <StatusBadge status={c.result} />
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={c.status} />
                        </TableCell>
                        <TableCell>
                          {c.attachment ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => equipmentService.openCalibrationPdf(c.id, c.attachment?.fileName)}
                            >
                              <FileText className="mr-1 h-4 w-4 text-red-600" />
                              PDF
                            </Button>
                          ) : (
                            '—'
                          )}
                        </TableCell>
                        <TableCell className="text-muted-foreground">{c.notes || '—'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="maintenance" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wrench className="h-5 w-5 text-navy-600" />
                Maintenance Records
              </CardTitle>
            </CardHeader>
            <CardContent>
              {maintenance.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No maintenance records found for this equipment.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Performed By</TableHead>
                      <TableHead>Cost (IDR)</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>PDF</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {maintenance.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell>{m.performedAt ? formatDate(m.performedAt) : '—'}</TableCell>
                        <TableCell>
                          <StatusBadge status={m.maintenanceType} />
                        </TableCell>
                        <TableCell>{m.description}</TableCell>
                        <TableCell>{m.performedBy}</TableCell>
                        <TableCell>{m.cost ? `Rp ${m.cost.toLocaleString('id-ID')}` : '—'}</TableCell>
                        <TableCell>
                          <StatusBadge status={m.status} />
                        </TableCell>
                        <TableCell>
                          {m.attachment ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => equipmentService.openMaintenancePdf(m.id, m.attachment?.fileName)}
                            >
                              <FileText className="mr-1 h-4 w-4 text-red-600" />
                              PDF
                            </Button>
                          ) : (
                            '—'
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="usage" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-teal-600" />
                Recent Usage History
              </CardTitle>
            </CardHeader>
            <CardContent>
              {usageLogs.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No usage history recorded for this equipment.
                </p>
              ) : (
                <div className="space-y-4">
                  {usageLogs.map((u) => (
                    <div key={u.id} className="flex items-start justify-between border-b pb-3 last:border-0">
                      <div>
                        <p className="font-medium text-sm">{u.purpose}</p>
                        <p className="text-xs text-muted-foreground">
                          Analyst: {u.analyst} • Sample: {u.sampleCode}
                        </p>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {u.usedAt ? formatDateTime(u.usedAt) : '—'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Equipment ({equipment.equipmentCode})</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Location</Label>
              <Input value={editLocation} onChange={(e) => setEditLocation(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Operational Status</Label>
              <Select
                value={editStatus}
                onValueChange={(v) => setEditStatus(v as ApiEquipmentOperationalStatus)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="available">Available</SelectItem>
                  <SelectItem value="in_use">In Use</SelectItem>
                  <SelectItem value="under_maintenance">Under Maintenance</SelectItem>
                  <SelectItem value="out_of_service">Out of Service</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Textarea rows={2} value={editNotes} onChange={(e) => setEditNotes(e.target.value)} />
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

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete Equipment"
        description={`Are you sure you want to delete ${equipment.name} (${equipment.equipmentCode})?`}
        variant="destructive"
        onConfirm={handleDelete}
        loading={deleting}
      />
    </div>
  );
}
