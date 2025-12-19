import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import { Plus, Search, Download, Trash2, Eye } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const Imports = () => {
  const [imports, setImports] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedImport, setSelectedImport] = useState(null);
  const [formData, setFormData] = useState({
    supplier_id: '',
    supplier_name: '',
    invoice_number: '',
    import_date: new Date().toISOString().split('T')[0],
    notes: '',
    items: []
  });
  const [newItem, setNewItem] = useState({
    product_id: '',
    product_sku: '',
    product_name: '',
    quantity: '',
    unit_cost: '',
    landed_cost: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [importsRes, suppliersRes, productsRes] = await Promise.all([
        axios.get(`${API_URL}/imports`),
        axios.get(`${API_URL}/suppliers`),
        axios.get(`${API_URL}/products`)
      ]);
      setImports(importsRes.data);
      setSuppliers(suppliersRes.data);
      setProducts(productsRes.data);
    } catch (error) {
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.items.length === 0) {
      toast.error('Please add at least one item');
      return;
    }

    try {
      const payload = {
        ...formData,
        import_date: new Date(formData.import_date).toISOString()
      };
      await axios.post(`${API_URL}/imports`, payload);
      toast.success('Import created successfully');
      setDialogOpen(false);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create import');
    }
  };

  const resetForm = () => {
    setFormData({
      supplier_id: '',
      supplier_name: '',
      invoice_number: '',
      import_date: new Date().toISOString().split('T')[0],
      notes: '',
      items: []
    });
    setNewItem({
      product_id: '',
      product_sku: '',
      product_name: '',
      quantity: '',
      unit_cost: '',
      landed_cost: ''
    });
  };

  const handleSupplierChange = (supplierId) => {
    const supplier = suppliers.find(s => s.id === supplierId);
    setFormData({
      ...formData,
      supplier_id: supplierId,
      supplier_name: supplier?.name || ''
    });
  };

  const handleProductChange = (productId) => {
    const product = products.find(p => p.id === productId);
    setNewItem({
      ...newItem,
      product_id: productId,
      product_sku: product?.sku || '',
      product_name: product?.name || '',
      unit_cost: product?.cost_price?.toString() || '',
      landed_cost: (product?.cost_price * 1.1)?.toFixed(2) || ''
    });
  };

  const addItem = () => {
    if (!newItem.product_id || !newItem.quantity || !newItem.landed_cost) {
      toast.error('Please fill all item fields');
      return;
    }
    setFormData({
      ...formData,
      items: [...formData.items, {
        ...newItem,
        quantity: parseInt(newItem.quantity),
        unit_cost: parseFloat(newItem.unit_cost),
        landed_cost: parseFloat(newItem.landed_cost)
      }]
    });
    setNewItem({
      product_id: '',
      product_sku: '',
      product_name: '',
      quantity: '',
      unit_cost: '',
      landed_cost: ''
    });
  };

  const removeItem = (index) => {
    setFormData({
      ...formData,
      items: formData.items.filter((_, i) => i !== index)
    });
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(value);
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  return (
    <div className="space-y-6" data-testid="imports-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 
            className="text-2xl font-bold text-[#f4f4f5] tracking-tight"
            style={{ fontFamily: 'Manrope, sans-serif' }}
          >
            Imports
          </h1>
          <p className="text-[#a1a1aa] text-sm mt-1">Track incoming stock from suppliers</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button 
              className="bg-blue-500 hover:bg-blue-600 text-white"
              data-testid="add-import-btn"
            >
              <Plus className="w-4 h-4 mr-2" />
              New Import
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#121214] border-[#27272a] max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle 
                className="text-[#f4f4f5]"
                style={{ fontFamily: 'Manrope, sans-serif' }}
              >
                Create New Import
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[#a1a1aa]">Supplier</Label>
                  <Select
                    value={formData.supplier_id}
                    onValueChange={handleSupplierChange}
                  >
                    <SelectTrigger 
                      className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                      data-testid="import-supplier"
                    >
                      <SelectValue placeholder="Select supplier" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#121214] border-[#27272a]">
                      {suppliers.map(s => (
                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-[#a1a1aa]">Invoice Number</Label>
                  <Input
                    value={formData.invoice_number}
                    onChange={(e) => setFormData({...formData, invoice_number: e.target.value})}
                    placeholder="INV-2024-001"
                    required
                    data-testid="import-invoice"
                    className="bg-[#09090b] border-[#27272a] text-[#f4f4f5] font-mono"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[#a1a1aa]">Import Date</Label>
                  <Input
                    type="date"
                    value={formData.import_date}
                    onChange={(e) => setFormData({...formData, import_date: e.target.value})}
                    required
                    data-testid="import-date"
                    className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[#a1a1aa]">Notes (Optional)</Label>
                  <Input
                    value={formData.notes}
                    onChange={(e) => setFormData({...formData, notes: e.target.value})}
                    placeholder="Additional notes..."
                    data-testid="import-notes"
                    className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                  />
                </div>
              </div>

              {/* Add Item Section */}
              <div className="border border-[#27272a] rounded-lg p-4 space-y-4">
                <h3 className="text-sm font-medium text-[#f4f4f5]">Add Items</h3>
                <div className="grid grid-cols-5 gap-3">
                  <div className="col-span-2">
                    <Select
                      value={newItem.product_id}
                      onValueChange={handleProductChange}
                    >
                      <SelectTrigger className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]">
                        <SelectValue placeholder="Select product" />
                      </SelectTrigger>
                      <SelectContent className="bg-[#121214] border-[#27272a]">
                        {products.map(p => (
                          <SelectItem key={p.id} value={p.id}>{p.sku} - {p.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Input
                    type="number"
                    value={newItem.quantity}
                    onChange={(e) => setNewItem({...newItem, quantity: e.target.value})}
                    placeholder="Qty"
                    className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                  />
                  <Input
                    type="number"
                    step="0.01"
                    value={newItem.landed_cost}
                    onChange={(e) => setNewItem({...newItem, landed_cost: e.target.value})}
                    placeholder="Landed Cost"
                    className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                  />
                  <Button
                    type="button"
                    onClick={addItem}
                    className="bg-emerald-500 hover:bg-emerald-600 text-white"
                  >
                    Add
                  </Button>
                </div>

                {/* Items List */}
                {formData.items.length > 0 && (
                  <div className="space-y-2 mt-4">
                    {formData.items.map((item, index) => (
                      <div 
                        key={index} 
                        className="flex items-center justify-between p-3 bg-[#09090b] rounded-lg border border-[#27272a]"
                      >
                        <div>
                          <span className="font-mono text-sm text-blue-400">{item.product_sku}</span>
                          <span className="text-[#a1a1aa] mx-2">×</span>
                          <span className="text-[#f4f4f5]">{item.quantity}</span>
                          <span className="text-[#a1a1aa] mx-2">@</span>
                          <span className="text-[#f4f4f5]">{formatCurrency(item.landed_cost)}</span>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeItem(index)}
                          className="text-red-400 hover:text-red-300 hover:bg-red-500/20"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                    <div className="flex justify-end pt-2 text-sm">
                      <span className="text-[#a1a1aa]">Total: </span>
                      <span className="text-[#f4f4f5] font-medium ml-2">
                        {formatCurrency(formData.items.reduce((sum, i) => sum + (i.quantity * i.landed_cost), 0))}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                  className="border-[#27272a] text-[#a1a1aa]"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  className="bg-blue-500 hover:bg-blue-600 text-white"
                  data-testid="import-submit"
                >
                  Create Import
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* View Import Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="bg-[#121214] border-[#27272a] max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-[#f4f4f5]" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Import Details
            </DialogTitle>
          </DialogHeader>
          {selectedImport && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-[#a1a1aa]">Invoice: </span>
                  <span className="text-[#f4f4f5] font-mono">{selectedImport.invoice_number}</span>
                </div>
                <div>
                  <span className="text-[#a1a1aa]">Supplier: </span>
                  <span className="text-[#f4f4f5]">{selectedImport.supplier_name}</span>
                </div>
                <div>
                  <span className="text-[#a1a1aa]">Date: </span>
                  <span className="text-[#f4f4f5]">{formatDate(selectedImport.import_date)}</span>
                </div>
                <div>
                  <span className="text-[#a1a1aa]">Total: </span>
                  <span className="text-[#f4f4f5] font-medium">{formatCurrency(selectedImport.total_cost)}</span>
                </div>
              </div>
              <div className="border-t border-[#27272a] pt-4">
                <h4 className="text-sm font-medium text-[#f4f4f5] mb-3">Items</h4>
                <div className="space-y-2">
                  {selectedImport.items?.map((item, idx) => (
                    <div key={idx} className="flex justify-between p-2 bg-[#09090b] rounded border border-[#27272a]">
                      <div>
                        <span className="font-mono text-blue-400 text-sm">{item.product_sku}</span>
                        <span className="text-[#a1a1aa] text-sm ml-2">{item.product_name}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[#f4f4f5]">{item.quantity} × {formatCurrency(item.landed_cost)}</span>
                        <span className="text-[#a1a1aa] text-xs block">Batch: {item.batch_number}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Imports Table */}
      <Card className="bg-[#121214] border-[#27272a]">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-[#27272a] hover:bg-transparent">
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Invoice</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Supplier</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Date</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium text-right">Items</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium text-right">Quantity</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium text-right">Total Cost</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-[#52525b] py-8">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : imports.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-[#52525b] py-8">
                    <Download className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    No imports found
                  </TableCell>
                </TableRow>
              ) : (
                imports.map((imp) => (
                  <TableRow 
                    key={imp.id} 
                    className="border-[#27272a] hover:bg-[#27272a]/30"
                    data-testid={`import-row-${imp.id}`}
                  >
                    <TableCell 
                      className="font-mono text-sm text-[#f4f4f5]"
                      style={{ fontFamily: 'JetBrains Mono, monospace' }}
                    >
                      {imp.invoice_number}
                    </TableCell>
                    <TableCell className="text-[#f4f4f5]">{imp.supplier_name}</TableCell>
                    <TableCell className="text-[#a1a1aa]">{formatDate(imp.import_date)}</TableCell>
                    <TableCell className="text-right text-[#a1a1aa]">{imp.items?.length || 0}</TableCell>
                    <TableCell className="text-right text-[#a1a1aa]">{imp.total_quantity}</TableCell>
                    <TableCell 
                      className="text-right tabular-nums text-[#f4f4f5] font-medium"
                      style={{ fontFamily: 'JetBrains Mono, monospace' }}
                    >
                      {formatCurrency(imp.total_cost)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedImport(imp);
                          setViewDialogOpen(true);
                        }}
                        className="text-[#a1a1aa] hover:text-[#f4f4f5] hover:bg-[#27272a]"
                        data-testid={`view-import-${imp.id}`}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default Imports;
