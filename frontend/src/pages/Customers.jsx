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
import { Plus, Search, Edit, Users } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const Customers = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    customer_type: 'dealer',
    email: '',
    phone: '',
    address: '',
    gst_number: '',
    credit_limit: '0'
  });

  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    try {
      const response = await axios.get(`${API_URL}/customers`);
      setCustomers(response.data);
    } catch (error) {
      toast.error('Failed to fetch customers');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        credit_limit: parseFloat(formData.credit_limit)
      };

      if (editingCustomer) {
        await axios.put(`${API_URL}/customers/${editingCustomer.id}`, payload);
        toast.success('Customer updated successfully');
      } else {
        await axios.post(`${API_URL}/customers`, payload);
        toast.success('Customer created successfully');
      }
      
      setDialogOpen(false);
      resetForm();
      fetchCustomers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to save customer');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      customer_type: 'dealer',
      email: '',
      phone: '',
      address: '',
      gst_number: '',
      credit_limit: '0'
    });
    setEditingCustomer(null);
  };

  const handleEdit = (customer) => {
    setEditingCustomer(customer);
    setFormData({
      name: customer.name,
      customer_type: customer.customer_type,
      email: customer.email,
      phone: customer.phone,
      address: customer.address,
      gst_number: customer.gst_number || '',
      credit_limit: customer.credit_limit?.toString() || '0'
    });
    setDialogOpen(true);
  };

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(value);
  };

  const getTypeBadge = (type) => {
    return type === 'dealer' 
      ? 'bg-blue-500/20 text-blue-400 border-blue-500/30'
      : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
  };

  return (
    <div className="space-y-6" data-testid="customers-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 
            className="text-2xl font-bold text-[#f4f4f5] tracking-tight"
            style={{ fontFamily: 'Manrope, sans-serif' }}
          >
            Customers
          </h1>
          <p className="text-[#a1a1aa] text-sm mt-1">Manage dealers and direct customers</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button 
              className="bg-blue-500 hover:bg-blue-600 text-white"
              data-testid="add-customer-btn"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Customer
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#121214] border-[#27272a] max-w-lg">
            <DialogHeader>
              <DialogTitle 
                className="text-[#f4f4f5]"
                style={{ fontFamily: 'Manrope, sans-serif' }}
              >
                {editingCustomer ? 'Edit Customer' : 'Add New Customer'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[#a1a1aa]">Name</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder="Company/Individual Name"
                    required
                    data-testid="customer-name"
                    className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[#a1a1aa]">Type</Label>
                  <Select
                    value={formData.customer_type}
                    onValueChange={(value) => setFormData({...formData, customer_type: value})}
                  >
                    <SelectTrigger 
                      className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                      data-testid="customer-type"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#121214] border-[#27272a]">
                      <SelectItem value="dealer">Dealer</SelectItem>
                      <SelectItem value="direct">Direct Customer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-[#a1a1aa]">Email</Label>
                  <Input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    placeholder="contact@example.com"
                    required
                    data-testid="customer-email"
                    className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[#a1a1aa]">Phone</Label>
                  <Input
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    placeholder="+91-9876543210"
                    required
                    data-testid="customer-phone"
                    className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-[#a1a1aa]">Address</Label>
                <Input
                  value={formData.address}
                  onChange={(e) => setFormData({...formData, address: e.target.value})}
                  placeholder="Full address"
                  required
                  data-testid="customer-address"
                  className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[#a1a1aa]">GST Number (Optional)</Label>
                  <Input
                    value={formData.gst_number}
                    onChange={(e) => setFormData({...formData, gst_number: e.target.value})}
                    placeholder="09ABCDE1234F1Z5"
                    data-testid="customer-gst"
                    className="bg-[#09090b] border-[#27272a] text-[#f4f4f5] font-mono"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[#a1a1aa]">Credit Limit (INR)</Label>
                  <Input
                    type="number"
                    value={formData.credit_limit}
                    onChange={(e) => setFormData({...formData, credit_limit: e.target.value})}
                    placeholder="100000"
                    data-testid="customer-credit"
                    className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                  />
                </div>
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
                  data-testid="customer-submit"
                >
                  {editingCustomer ? 'Update' : 'Create'} Customer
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
          placeholder="Search customers..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          data-testid="customer-search"
          className="pl-10 bg-[#121214] border-[#27272a] text-[#f4f4f5] placeholder:text-[#52525b]"
        />
      </div>

      {/* Customers Table */}
      <Card className="bg-[#121214] border-[#27272a]">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-[#27272a] hover:bg-transparent">
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Name</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Type</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Email</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Phone</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">GST</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium text-right">Credit Limit</TableHead>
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
              ) : filteredCustomers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-[#52525b] py-8">
                    <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    No customers found
                  </TableCell>
                </TableRow>
              ) : (
                filteredCustomers.map((customer) => (
                  <TableRow 
                    key={customer.id} 
                    className="border-[#27272a] hover:bg-[#27272a]/30"
                    data-testid={`customer-row-${customer.id}`}
                  >
                    <TableCell className="text-[#f4f4f5] font-medium">{customer.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={getTypeBadge(customer.customer_type)}>
                        {customer.customer_type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-[#a1a1aa]">{customer.email}</TableCell>
                    <TableCell className="text-[#a1a1aa]">{customer.phone}</TableCell>
                    <TableCell 
                      className="font-mono text-sm text-[#a1a1aa]"
                      style={{ fontFamily: 'JetBrains Mono, monospace' }}
                    >
                      {customer.gst_number || '-'}
                    </TableCell>
                    <TableCell 
                      className="text-right tabular-nums text-[#f4f4f5]"
                      style={{ fontFamily: 'JetBrains Mono, monospace' }}
                    >
                      {formatCurrency(customer.credit_limit)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(customer)}
                        className="text-[#a1a1aa] hover:text-[#f4f4f5] hover:bg-[#27272a]"
                        data-testid={`edit-customer-${customer.id}`}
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

export default Customers;
