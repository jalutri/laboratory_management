import { useEffect, useState } from 'react';
import { Plus, ShieldAlert, Trash2 } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getMasterData } from '@/services/mockApi';
import { generateId } from '@/utils/helpers';
import { useRole } from '@/contexts/RoleContext';
import type { MasterDataItem } from '@/types';

const CATEGORIES = [
  { key: 'product_type', label: 'Product Types' },
  { key: 'unit', label: 'Units' },
  { key: 'test_method', label: 'Test Methods' },
  { key: 'supplier', label: 'Suppliers' },
  { key: 'equipment_category', label: 'Equipment Categories' },
];

export default function MasterDataManagement() {
  const { hasPermission } = useRole();
  const [items, setItems] = useState<MasterDataItem[]>([]);
  const [category, setCategory] = useState('product_type');
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    setLoading(true);
    getMasterData()
      .then(setItems)
      .finally(() => setLoading(false));
  }, []);

  if (!hasPermission('master_data.view')) {
    return (
      <Card className="p-8 text-center">
        <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-red-500" />
        <h2 className="text-lg font-semibold">Access Denied</h2>
        <p className="text-sm text-muted-foreground">
          You do not have permission to view Master Data.
        </p>
      </Card>
    );
  }

  const canManage = hasPermission('master_data.manage');

  const filtered = items.filter((i) => i.category === category);

  const handleAdd = () => {
    if (!code.trim() || !name.trim()) return;
    const newItem: MasterDataItem = {
      id: generateId(),
      category,
      code: code.trim().toUpperCase(),
      name: name.trim(),
      description: description.trim() || undefined,
      isActive,
      sortOrder: filtered.length + 1,
    };
    setItems((prev) => [...prev, newItem]);
    setDialogOpen(false);
    setCode('');
    setName('');
    setDescription('');
  };

  const handleDelete = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Master Data Management"
        description="Configure reference tables for products, units, test methods, suppliers, and equipment"
        actions={
          canManage ? (
            <Button onClick={() => setDialogOpen(true)} className="bg-navy-800 hover:bg-navy-700">
              <Plus className="mr-2 h-4 w-4" /> Add Item
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardContent className="pt-6">
          <Tabs value={category} onValueChange={setCategory} className="mb-4">
            <TabsList className="flex-wrap h-auto">
              {CATEGORIES.map((c) => (
                <TabsTrigger key={c.key} value={c.key}>
                  {c.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          {loading ? (
            <div className="py-10 text-center text-muted-foreground">Loading master data...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Order</TableHead>
                  {canManage && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={canManage ? 6 : 5} className="py-8 text-center text-muted-foreground">
                      No items in this category yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-mono text-xs font-medium">{item.code}</TableCell>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell className="text-muted-foreground">{item.description || '—'}</TableCell>
                      <TableCell>
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                            item.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {item.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </TableCell>
                      <TableCell>{item.sortOrder}</TableCell>
                      {canManage && (
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" onClick={() => handleDelete(item.id)}>
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Master Data Item</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Code</Label>
              <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g., PRD-004" />
            </div>
            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Item name" />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional description"
              />
            </div>
            <div className="flex items-center justify-between pt-2">
              <Label>Active</Label>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAdd} className="bg-navy-800 hover:bg-navy-700">
              Save Item
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
