import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { Plus, RefreshCw, ShieldAlert } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import masterDataService, { type MasterDataBundle } from '@/services/masterDataService';
import { useRole } from '@/contexts/RoleContext';

type MasterTab =
  | 'material_types'
  | 'products'
  | 'units'
  | 'test_methods'
  | 'suppliers'
  | 'equipment_categories'
  | 'specifications';

const TABS: { key: MasterTab; label: string }[] = [
  { key: 'material_types', label: 'Material Types' },
  { key: 'products', label: 'Products' },
  { key: 'units', label: 'Units' },
  { key: 'test_methods', label: 'Test Methods' },
  { key: 'suppliers', label: 'Suppliers' },
  { key: 'equipment_categories', label: 'Equipment Categories' },
  { key: 'specifications', label: 'Specifications' },
];

export default function MasterDataManagement() {
  const { hasPermission } = useRole();
  const [bundle, setBundle] = useState<MasterDataBundle | null>(null);
  const [activeTab, setActiveTab] = useState<MasterTab>('material_types');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add Specification Version Dialog
  const [specDialogOpen, setSpecDialogOpen] = useState(false);
  const [savingSpec, setSavingSpec] = useState(false);
  const [specError, setSpecError] = useState<string | null>(null);
  const [parameterId, setParameterId] = useState('');
  const [materialTypeId, setMaterialTypeId] = useState('all');
  const [minValue, setMinValue] = useState('');
  const [maxValue, setMaxValue] = useState('');
  const [expectedText, setExpectedText] = useState('');
  const [standardLabel, setStandardLabel] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState(new Date().toISOString().slice(0, 10));
  const [sourceReference, setSourceReference] = useState('');

  const loadMasterData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await masterDataService.getBundle();
      setBundle(res.data.data);
    } catch (err) {
      if (isAxiosError(err)) {
        const msg = (err.response?.data as { message?: string } | undefined)?.message;
        setError(msg || 'Failed to load master data.');
      } else {
        setError('Failed to load master data.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMasterData();
  }, []);

  if (!hasPermission('master_data.manage')) {
    return (
      <Card className="p-8 text-center">
        <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-red-500" />
        <h2 className="text-lg font-semibold">Access Denied</h2>
        <p className="text-sm text-muted-foreground">
          You do not have permission to manage Master Data.
        </p>
      </Card>
    );
  }

  const handleSaveSpec = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parameterId || !standardLabel.trim() || !effectiveFrom || !sourceReference.trim()) {
      setSpecError('Parameter, standard label, effective date, and source reference are required.');
      return;
    }
    setSavingSpec(true);
    setSpecError(null);
    try {
      await masterDataService.createSpecification({
        test_parameter_id: Number(parameterId),
        material_type_id: materialTypeId !== 'all' ? Number(materialTypeId) : null,
        min_value: minValue !== '' ? Number(minValue) : null,
        max_value: maxValue !== '' ? Number(maxValue) : null,
        expected_text: expectedText.trim() || null,
        standard_label: standardLabel.trim(),
        effective_from: effectiveFrom,
        source_reference: sourceReference.trim(),
      });
      setSpecDialogOpen(false);
      setStandardLabel('');
      setMinValue('');
      setMaxValue('');
      setExpectedText('');
      setSourceReference('');
      await loadMasterData();
    } catch (err) {
      if (isAxiosError(err)) {
        const resp = err.response?.data as
          | { message?: string; errors?: Record<string, string[]> }
          | undefined;
        const firstErr = resp?.errors ? Object.values(resp.errors).flat()[0] : undefined;
        setSpecError(firstErr || resp?.message || 'Failed to save specification version.');
      } else {
        setSpecError('Failed to save specification version.');
      }
    } finally {
      setSavingSpec(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Master Data Management"
        description="Reference tables from database for materials, products, units, test methods, suppliers, and specifications"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={loadMasterData} disabled={loading}>
              <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button
              onClick={() => {
                setSpecError(null);
                setSpecDialogOpen(true);
              }}
              className="bg-navy-800 hover:bg-navy-700"
            >
              <Plus className="mr-2 h-4 w-4" /> Add Specification Version
            </Button>
          </div>
        }
      />

      <Card>
        <CardContent className="pt-6 space-y-4">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as MasterTab)}>
            <TabsList className="flex-wrap h-auto">
              {TABS.map((t) => (
                <TabsTrigger key={t.key} value={t.key}>
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          {error && (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-10 text-center text-muted-foreground">Loading master data...</div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              {activeTab === 'material_types' && (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Description</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(bundle?.materialTypes ?? []).map((mt) => (
                      <TableRow key={mt.id}>
                        <TableCell className="font-mono text-xs font-medium">{mt.code}</TableCell>
                        <TableCell className="font-medium">{mt.name}</TableCell>
                        <TableCell className="text-muted-foreground">{mt.description || '—'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}

              {activeTab === 'products' && (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Product Name</TableHead>
                      <TableHead>Scientific Name</TableHead>
                      <TableHead>Material Type</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(bundle?.products ?? []).map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-mono text-xs font-medium">{p.code}</TableCell>
                        <TableCell className="font-medium">{p.name}</TableCell>
                        <TableCell className="italic text-muted-foreground">{p.scientific_name || '—'}</TableCell>
                        <TableCell>{p.material_type?.name || '—'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}

              {activeTab === 'units' && (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Symbol</TableHead>
                      <TableHead>Category</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(bundle?.units ?? []).map((u) => (
                      <TableRow key={u.id}>
                        <TableCell className="font-mono text-xs font-medium">{u.code}</TableCell>
                        <TableCell className="font-medium">{u.name}</TableCell>
                        <TableCell>{u.symbol}</TableCell>
                        <TableCell className="capitalize text-muted-foreground">{u.category}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}

              {activeTab === 'test_methods' && (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Method Name</TableHead>
                      <TableHead>Standard Reference</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(bundle?.testMethods ?? []).map((m) => (
                      <TableRow key={m.id}>
                        <TableCell className="font-mono text-xs font-medium">{m.code}</TableCell>
                        <TableCell className="font-medium">{m.name}</TableCell>
                        <TableCell className="text-muted-foreground">{m.standard_reference || '—'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}

              {activeTab === 'suppliers' && (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Supplier Name</TableHead>
                      <TableHead>Contact Person</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Email</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(bundle?.suppliers ?? []).map((s) => (
                      <TableRow key={s.id}>
                        <TableCell className="font-mono text-xs font-medium">{s.code}</TableCell>
                        <TableCell className="font-medium">{s.name}</TableCell>
                        <TableCell>{s.contact_person || '—'}</TableCell>
                        <TableCell className="text-muted-foreground">{s.phone || '—'}</TableCell>
                        <TableCell className="text-muted-foreground">{s.email || '—'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}

              {activeTab === 'equipment_categories' && (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Category Name</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(bundle?.equipmentCategories ?? []).map((ec) => (
                      <TableRow key={ec.id}>
                        <TableCell className="font-mono text-xs font-medium">{ec.code}</TableCell>
                        <TableCell className="font-medium">{ec.name}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}

              {activeTab === 'specifications' && (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Parameter</TableHead>
                      <TableHead>Scope</TableHead>
                      <TableHead>Standard Label</TableHead>
                      <TableHead>Min / Max / Expected</TableHead>
                      <TableHead>Version</TableHead>
                      <TableHead>Source Reference</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(bundle?.specifications ?? []).map((sp) => (
                      <TableRow key={sp.id}>
                        <TableCell className="font-medium">{sp.parameter?.name || `#${sp.test_parameter_id}`}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {sp.product?.name || sp.material_type?.name || 'Global'}
                        </TableCell>
                        <TableCell>{sp.standard_label}</TableCell>
                        <TableCell className="font-mono text-xs">
                          {sp.expected_text
                            ? sp.expected_text
                            : `${sp.min_value ?? '—'} .. ${sp.max_value ?? '—'}`}
                        </TableCell>
                        <TableCell>v{sp.version}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {sp.source_reference || '—'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={specDialogOpen} onOpenChange={setSpecDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Specification Version</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveSpec} className="space-y-4">
            {specError && (
              <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {specError}
              </div>
            )}
            <div className="space-y-1.5">
              <Label>Test Parameter *</Label>
              <Select value={parameterId} onValueChange={setParameterId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select test parameter" />
                </SelectTrigger>
                <SelectContent>
                  {(bundle?.testParameters ?? []).map((tp) => (
                    <SelectItem key={tp.id} value={String(tp.id)}>
                      {tp.name} ({tp.unit})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Material Type Scope</Label>
              <Select value={materialTypeId} onValueChange={setMaterialTypeId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Global (All Materials)</SelectItem>
                  {(bundle?.materialTypes ?? []).map((mt) => (
                    <SelectItem key={mt.id} value={String(mt.id)}>
                      {mt.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Min Value</Label>
                <Input
                  type="number"
                  step="any"
                  value={minValue}
                  onChange={(e) => setMinValue(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Max Value</Label>
                <Input
                  type="number"
                  step="any"
                  value={maxValue}
                  onChange={(e) => setMaxValue(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Expected Text</Label>
                <Input
                  placeholder="e.g., Negative"
                  value={expectedText}
                  onChange={(e) => setExpectedText(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Standard Label *</Label>
              <Input
                required
                placeholder="e.g., <= 10 MPN/g (SNI 2026)"
                value={standardLabel}
                onChange={(e) => setStandardLabel(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Effective From *</Label>
                <Input
                  type="date"
                  required
                  value={effectiveFrom}
                  onChange={(e) => setEffectiveFrom(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Source Reference *</Label>
                <Input
                  required
                  placeholder="e.g., SNI 2332.1"
                  value={sourceReference}
                  onChange={(e) => setSourceReference(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setSpecDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingSpec}>
                {savingSpec ? 'Saving...' : 'Save Specification'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
