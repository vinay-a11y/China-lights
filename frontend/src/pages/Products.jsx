import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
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
import { Plus, Search, Edit, Package } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const Products = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState({
    sku: '',
    name: '',
    wattage: '',
    beam_type: 'spot',
    voltage: '220V AC',
    cost_price: '',
    selling_price: '',
    warranty_months: '12',
    description: ''
  });

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${API_URL}/products`);
      setProducts(response.data);
    } catch (error) {
      toast.error('Failed to fetch products');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        wattage: parseFloat(formData.wattage),
        cost_price: parseFloat(formData.cost_price),
        selling_price: parseFloat(formData.selling_price),
        warranty_months: parseInt(formData.warranty_months)
      };

      if (editingProduct) {
        await axios.put(`${API_URL}/products/${editingProduct.id}`, payload);
        toast.success('Product updated successfully');
      } else {
        await axios.post(`${API_URL}/products`, payload);
        toast.success('Product created successfully');
      }
      
      setDialogOpen(false);
      resetForm();
      fetchProducts();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to save product');
    }
  };

  const resetForm = () => {
    setFormData({
      sku: '',
      name: '',
      wattage: '',
      beam_type: 'spot',
      voltage: '220V AC',
      cost_price: '',
      selling_price: '',
      warranty_months: '12',
      description: ''
    });
    setEditingProduct(null);
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setFormData({
      sku: product.sku,
      name: product.name,
      wattage: product.wattage.toString(),
      beam_type: product.beam_type,
      voltage: product.voltage,
      cost_price: product.cost_price.toString(),
      selling_price: product.selling_price.toString(),
      warranty_months: product.warranty_months.toString(),
      description: product.description || ''
    });
    setDialogOpen(true);
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(value);
  };

  const getBeamTypeBadge = (type) => {
    const colors = {
      spot: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      flood: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
      combo: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    };
    return colors[type] || 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30';
  };

  return (
    <div className="space-y-6" data-testid="products-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 
            className="text-2xl font-bold text-[#f4f4f5] tracking-tight"
            style={{ fontFamily: 'Manrope, sans-serif' }}
          >
            Products
          </h1>
          <p className="text-[#a1a1aa] text-sm mt-1">Manage your LED lighting inventory</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button 
              className="bg-blue-500 hover:bg-blue-600 text-white"
              data-testid="add-product-btn"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Product
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#121214] border-[#27272a] max-w-2xl">
            <DialogHeader>
              <DialogTitle 
                className="text-[#f4f4f5]"
                style={{ fontFamily: 'Manrope, sans-serif' }}
              >
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[#a1a1aa]">SKU</Label>
                  <Input
                    value={formData.sku}
                    onChange={(e) => setFormData({...formData, sku: e.target.value})}
                    placeholder="LED-SPOT-50W"
                    required
                    disabled={!!editingProduct}
                    data-testid="product-sku"
                    className="bg-[#09090b] border-[#27272a] text-[#f4f4f5] font-mono"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[#a1a1aa]">Name</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder="Pro Spotlight 50W"
                    required
                    data-testid="product-name"
                    className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[#a1a1aa]">Wattage</Label>
                  <Input
                    type="number"
                    value={formData.wattage}
                    onChange={(e) => setFormData({...formData, wattage: e.target.value})}
                    placeholder="50"
                    required
                    data-testid="product-wattage"
                    className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[#a1a1aa]">Beam Type</Label>
                  <Select
                    value={formData.beam_type}
                    onValueChange={(value) => setFormData({...formData, beam_type: value})}
                  >
                    <SelectTrigger 
                      className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                      data-testid="product-beam-type"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#121214] border-[#27272a]">
                      <SelectItem value="spot">Spot</SelectItem>
                      <SelectItem value="flood">Flood</SelectItem>
                      <SelectItem value="combo">Combo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-[#a1a1aa]">Voltage</Label>
                  <Input
                    value={formData.voltage}
                    onChange={(e) => setFormData({...formData, voltage: e.target.value})}
                    placeholder="220V AC"
                    required
                    data-testid="product-voltage"
                    className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[#a1a1aa]">Warranty (months)</Label>
                  <Input
                    type="number"
                    value={formData.warranty_months}
                    onChange={(e) => setFormData({...formData, warranty_months: e.target.value})}
                    placeholder="12"
                    required
                    data-testid="product-warranty"
                    className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[#a1a1aa]">Cost Price (INR)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.cost_price}
                    onChange={(e) => setFormData({...formData, cost_price: e.target.value})}
                    placeholder="450.00"
                    required
                    data-testid="product-cost"
                    className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[#a1a1aa]">Selling Price (INR)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.selling_price}
                    onChange={(e) => setFormData({...formData, selling_price: e.target.value})}
                    placeholder="799.00"
                    required
                    data-testid="product-price"
                    className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-[#a1a1aa]">Description</Label>
                <Input
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  placeholder="Product description..."
                  data-testid="product-description"
                  className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                />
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
                  data-testid="product-submit"
                >
                  {editingProduct ? 'Update' : 'Create'} Product
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#52525b]" />
        <Input
          placeholder="Search products..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          data-testid="product-search"
          className="pl-10 bg-[#121214] border-[#27272a] text-[#f4f4f5] placeholder:text-[#52525b]"
        />
      </div>

      {/* Products Table */}
      <Card className="bg-[#121214] border-[#27272a]">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-[#27272a] hover:bg-transparent">
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">SKU</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Name</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Wattage</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Beam</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium text-right">Cost</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium text-right">Price</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Warranty</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-[#52525b] py-8">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : filteredProducts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-[#52525b] py-8">
                    <Package className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    No products found
                  </TableCell>
                </TableRow>
              ) : (
                filteredProducts.map((product) => (
                  <TableRow 
                    key={product.id} 
                    className="border-[#27272a] hover:bg-[#27272a]/30"
                    data-testid={`product-row-${product.sku}`}
                  >
                    <TableCell 
                      className="font-mono text-sm text-[#f4f4f5]"
                      style={{ fontFamily: 'JetBrains Mono, monospace' }}
                    >
                      {product.sku}
                    </TableCell>
                    <TableCell className="text-[#f4f4f5]">{product.name}</TableCell>
                    <TableCell className="text-[#a1a1aa]">{product.wattage}W</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={getBeamTypeBadge(product.beam_type)}>
                        {product.beam_type}
                      </Badge>
                    </TableCell>
                    <TableCell 
                      className="text-right tabular-nums text-[#a1a1aa]"
                      style={{ fontFamily: 'JetBrains Mono, monospace' }}
                    >
                      {formatCurrency(product.cost_price)}
                    </TableCell>
                    <TableCell 
                      className="text-right tabular-nums text-[#f4f4f5] font-medium"
                      style={{ fontFamily: 'JetBrains Mono, monospace' }}
                    >
                      {formatCurrency(product.selling_price)}
                    </TableCell>
                    <TableCell className="text-[#a1a1aa]">{product.warranty_months}m</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(product)}
                        className="text-[#a1a1aa] hover:text-[#f4f4f5] hover:bg-[#27272a]"
                        data-testid={`edit-product-${product.sku}`}
                      >
                        <Edit className="w-4 h-4" />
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

export default Products;
