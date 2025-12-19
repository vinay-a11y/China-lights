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
import { Plus, Search, Eye, ShoppingCart, Trash2, FileText } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const Sales = () => {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [formData, setFormData] = useState({
    customer_id: '',
    customer_name: '',
    notes: '',
    items: []
  });
  const [newItem, setNewItem] = useState({
    product_id: '',
    product_sku: '',
    product_name: '',
    quantity: '',
    unit_price: '',
    discount_percent: '0'
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [ordersRes, customersRes, productsRes, inventoryRes] = await Promise.all([
        axios.get(`${API_URL}/sales-orders`),
        axios.get(`${API_URL}/customers`),
        axios.get(`${API_URL}/products`),
        axios.get(`${API_URL}/inventory`)
      ]);
      setOrders(ordersRes.data);
      setCustomers(customersRes.data);
      setProducts(productsRes.data);
      setInventory(inventoryRes.data);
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
      await axios.post(`${API_URL}/sales-orders`, formData);
      toast.success('Sales order created successfully');
      setDialogOpen(false);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create order');
    }
  };

  const resetForm = () => {
    setFormData({
      customer_id: '',
      customer_name: '',
      notes: '',
      items: []
    });
    setNewItem({
      product_id: '',
      product_sku: '',
      product_name: '',
      quantity: '',
      unit_price: '',
      discount_percent: '0'
    });
  };

  const handleCustomerChange = (customerId) => {
    const customer = customers.find(c => c.id === customerId);
    setFormData({
      ...formData,
      customer_id: customerId,
      customer_name: customer?.name || ''
    });
  };

  const handleProductChange = (productId) => {
    const product = products.find(p => p.id === productId);
    const stock = inventory.find(i => i.product_id === productId);
    setNewItem({
      ...newItem,
      product_id: productId,
      product_sku: product?.sku || '',
      product_name: product?.name || '',
      unit_price: product?.selling_price?.toString() || '',
      available: stock?.available_quantity || 0
    });
  };

  const addItem = () => {
    if (!newItem.product_id || !newItem.quantity || !newItem.unit_price) {
      toast.error('Please fill all item fields');
      return;
    }
    
    const stock = inventory.find(i => i.product_id === newItem.product_id);
    if (stock && parseInt(newItem.quantity) > stock.available_quantity) {
      toast.error(`Only ${stock.available_quantity} units available`);
      return;
    }

    setFormData({
      ...formData,
      items: [...formData.items, {
        product_id: newItem.product_id,
        product_sku: newItem.product_sku,
        product_name: newItem.product_name,
        quantity: parseInt(newItem.quantity),
        unit_price: parseFloat(newItem.unit_price),
        discount_percent: parseFloat(newItem.discount_percent) || 0
      }]
    });
    setNewItem({
      product_id: '',
      product_sku: '',
      product_name: '',
      quantity: '',
      unit_price: '',
      discount_percent: '0'
    });
  };

  const removeItem = (index) => {
    setFormData({
      ...formData,
      items: formData.items.filter((_, i) => i !== index)
    });
  };

  const createInvoice = async (orderId) => {
    try {
      await axios.post(`${API_URL}/invoices`, { sales_order_id: orderId });
      toast.success('Invoice created successfully');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create invoice');
    }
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

  const getStatusBadge = (status) => {
    const colors = {
      draft: 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30',
      confirmed: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      shipped: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
      delivered: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
      cancelled: 'bg-red-500/20 text-red-400 border-red-500/30',
    };
    return colors[status] || 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30';
  };

  const calculateTotal = () => {
    const subtotal = formData.items.reduce((sum, item) => {
      const itemTotal = item.quantity * item.unit_price;
      const discount = itemTotal * (item.discount_percent / 100);
      return sum + (itemTotal - discount);
    }, 0);
    const tax = subtotal * 0.18;
    return { subtotal, tax, total: subtotal + tax };
  };

  return (
    <div className="space-y-6" data-testid="sales-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 
            className="text-2xl font-bold text-[#f4f4f5] tracking-tight"
            style={{ fontFamily: 'Manrope, sans-serif' }}
          >
            Sales Orders
          </h1>
          <p className="text-[#a1a1aa] text-sm mt-1">Manage sales and create invoices</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button 
              className="bg-blue-500 hover:bg-blue-600 text-white"
              data-testid="create-order-btn"
            >
              <Plus className="w-4 h-4 mr-2" />
              New Order
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#121214] border-[#27272a] max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle 
                className="text-[#f4f4f5]"
                style={{ fontFamily: 'Manrope, sans-serif' }}
              >
                Create Sales Order
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[#a1a1aa]">Customer</Label>
                  <Select
                    value={formData.customer_id}
                    onValueChange={handleCustomerChange}
                  >
                    <SelectTrigger 
                      className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                      data-testid="order-customer"
                    >
                      <SelectValue placeholder="Select customer" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#121214] border-[#27272a]">
                      {customers.map(c => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name} ({c.customer_type})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-[#a1a1aa]">Notes (Optional)</Label>
                  <Input
                    value={formData.notes}
                    onChange={(e) => setFormData({...formData, notes: e.target.value})}
                    placeholder="Order notes..."
                    data-testid="order-notes"
                    className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                  />
                </div>
              </div>

              {/* Add Item Section */}
              <div className="border border-[#27272a] rounded-lg p-4 space-y-4">
                <h3 className="text-sm font-medium text-[#f4f4f5]">Add Items</h3>
                <div className="grid grid-cols-12 gap-3">
                  <div className="col-span-4">
                    <Select
                      value={newItem.product_id}
                      onValueChange={handleProductChange}
                    >
                      <SelectTrigger className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]">
                        <SelectValue placeholder="Select product" />
                      </SelectTrigger>
                      <SelectContent className="bg-[#121214] border-[#27272a]">
                        {products.map(p => {
                          const stock = inventory.find(i => i.product_id === p.id);
                          return (
                            <SelectItem key={p.id} value={p.id}>
                              {p.sku} - {p.name} ({stock?.available_quantity || 0} avail)
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2">
                    <Input
                      type="number"
                      value={newItem.quantity}
                      onChange={(e) => setNewItem({...newItem, quantity: e.target.value})}
                      placeholder="Qty"
                      className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                    />
                  </div>
                  <div className="col-span-2">
                    <Input
                      type="number"
                      step="0.01"
                      value={newItem.unit_price}
                      onChange={(e) => setNewItem({...newItem, unit_price: e.target.value})}
                      placeholder="Price"
                      className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                    />
                  </div>
                  <div className="col-span-2">
                    <Input
                      type="number"
                      value={newItem.discount_percent}
                      onChange={(e) => setNewItem({...newItem, discount_percent: e.target.value})}
                      placeholder="Disc %"
                      className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                    />
                  </div>
                  <div className="col-span-2">
                    <Button
                      type="button"
                      onClick={addItem}
                      className="w-full bg-emerald-500 hover:bg-emerald-600 text-white"
                    >
                      Add
                    </Button>
                  </div>
                </div>

                {/* Items List */}
                {formData.items.length > 0 && (
                  <div className="space-y-2 mt-4">
                    {formData.items.map((item, index) => (
                      <div 
                        key={index} 
                        className="flex items-center justify-between p-3 bg-[#09090b] rounded-lg border border-[#27272a]"
                      >
                        <div className="flex-1">
                          <span className="font-mono text-sm text-blue-400">{item.product_sku}</span>
                          <span className="text-[#a1a1aa] text-sm ml-2">{item.product_name}</span>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="text-[#f4f4f5]">
                            {item.quantity} × {formatCurrency(item.unit_price)}
                            {item.discount_percent > 0 && (
                              <span className="text-emerald-400 text-sm ml-1">(-{item.discount_percent}%)</span>
                            )}
                          </span>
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
                      </div>
                    ))}
                    <div className="flex flex-col items-end gap-1 pt-2 text-sm border-t border-[#27272a]">
                      <div>
                        <span className="text-[#a1a1aa]">Subtotal: </span>
                        <span className="text-[#f4f4f5]">{formatCurrency(calculateTotal().subtotal)}</span>
                      </div>
                      <div>
                        <span className="text-[#a1a1aa]">Tax (18%): </span>
                        <span className="text-[#f4f4f5]">{formatCurrency(calculateTotal().tax)}</span>
                      </div>
                      <div className="text-base font-medium">
                        <span className="text-[#a1a1aa]">Total: </span>
                        <span className="text-[#f4f4f5]">{formatCurrency(calculateTotal().total)}</span>
                      </div>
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
                  data-testid="order-submit"
                >
                  Create Order
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* View Order Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="bg-[#121214] border-[#27272a] max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-[#f4f4f5]" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Order Details
            </DialogTitle>
          </DialogHeader>
          {selectedOrder && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-[#a1a1aa]">Order #: </span>
                  <span className="text-[#f4f4f5] font-mono">{selectedOrder.order_number}</span>
                </div>
                <div>
                  <span className="text-[#a1a1aa]">Customer: </span>
                  <span className="text-[#f4f4f5]">{selectedOrder.customer_name}</span>
                </div>
                <div>
                  <span className="text-[#a1a1aa]">Date: </span>
                  <span className="text-[#f4f4f5]">{formatDate(selectedOrder.created_at)}</span>
                </div>
                <div>
                  <span className="text-[#a1a1aa]">Status: </span>
                  <Badge variant="outline" className={getStatusBadge(selectedOrder.status)}>
                    {selectedOrder.status}
                  </Badge>
                </div>
              </div>
              <div className="border-t border-[#27272a] pt-4">
                <h4 className="text-sm font-medium text-[#f4f4f5] mb-3">Items</h4>
                <div className="space-y-2">
                  {selectedOrder.items?.map((item, idx) => (
                    <div key={idx} className="flex justify-between p-2 bg-[#09090b] rounded border border-[#27272a]">
                      <div>
                        <span className="font-mono text-blue-400 text-sm">{item.product_sku}</span>
                        <span className="text-[#a1a1aa] text-sm ml-2">{item.product_name}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[#f4f4f5]">
                          {item.quantity} × {formatCurrency(item.unit_price)}
                        </span>
                        <span className="text-[#a1a1aa] text-sm block">= {formatCurrency(item.subtotal)}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex flex-col items-end gap-1 pt-4 text-sm">
                  <div>
                    <span className="text-[#a1a1aa]">Subtotal: </span>
                    <span className="text-[#f4f4f5]">{formatCurrency(selectedOrder.subtotal)}</span>
                  </div>
                  <div>
                    <span className="text-[#a1a1aa]">Tax ({selectedOrder.tax_percent}%): </span>
                    <span className="text-[#f4f4f5]">{formatCurrency(selectedOrder.tax_amount)}</span>
                  </div>
                  <div className="text-base font-medium pt-2 border-t border-[#27272a]">
                    <span className="text-[#a1a1aa]">Grand Total: </span>
                    <span className="text-[#f4f4f5]">{formatCurrency(selectedOrder.grand_total)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Orders Table */}
      <Card className="bg-[#121214] border-[#27272a]">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-[#27272a] hover:bg-transparent">
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Order #</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Customer</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Date</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium text-right">Items</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium text-right">Total</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Status</TableHead>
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
              ) : orders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-[#52525b] py-8">
                    <ShoppingCart className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    No sales orders found
                  </TableCell>
                </TableRow>
              ) : (
                orders.map((order) => (
                  <TableRow 
                    key={order.id} 
                    className="border-[#27272a] hover:bg-[#27272a]/30"
                    data-testid={`order-row-${order.id}`}
                  >
                    <TableCell 
                      className="font-mono text-sm text-[#f4f4f5]"
                      style={{ fontFamily: 'JetBrains Mono, monospace' }}
                    >
                      {order.order_number}
                    </TableCell>
                    <TableCell className="text-[#f4f4f5]">{order.customer_name}</TableCell>
                    <TableCell className="text-[#a1a1aa]">{formatDate(order.created_at)}</TableCell>
                    <TableCell className="text-right text-[#a1a1aa]">{order.items?.length || 0}</TableCell>
                    <TableCell 
                      className="text-right tabular-nums text-[#f4f4f5] font-medium"
                      style={{ fontFamily: 'JetBrains Mono, monospace' }}
                    >
                      {formatCurrency(order.grand_total)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={getStatusBadge(order.status)}>
                        {order.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedOrder(order);
                            setViewDialogOpen(true);
                          }}
                          className="text-[#a1a1aa] hover:text-[#f4f4f5] hover:bg-[#27272a]"
                          data-testid={`view-order-${order.id}`}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => createInvoice(order.id)}
                          className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/20"
                          title="Generate Invoice"
                          data-testid={`invoice-order-${order.id}`}
                        >
                          <FileText className="w-4 h-4" />
                        </Button>
                      </div>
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

export default Sales;
