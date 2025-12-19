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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import { Plus, Search, Edit, Truck } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const Suppliers = () => {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    contact_person: '',
    email: '',
    phone: '',
    address: '',
    gst_number: ''
  });

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const fetchSuppliers = async () => {
    try {
      const response = await axios.get(`${API_URL}/suppliers`);
      setSuppliers(response.data);
    } catch (error) {
      toast.error('Failed to fetch suppliers');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingSupplier) {
        await axios.put(`${API_URL}/suppliers/${editingSupplier.id}`, formData);
        toast.success('Supplier updated successfully');
      } else {
        await axios.post(`${API_URL}/suppliers`, formData);
        toast.success('Supplier created successfully');
      }
      
      setDialogOpen(false);
      resetForm();
      fetchSuppliers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to save supplier');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      contact_person: '',
      email: '',
      phone: '',
      address: '',
      gst_number: ''
    });
    setEditingSupplier(null);
  };

  const handleEdit = (supplier) => {
    setEditingSupplier(supplier);
    setFormData({
      name: supplier.name,
      contact_person: supplier.contact_person,
      email: supplier.email,
      phone: supplier.phone,
      address: supplier.address,
      gst_number: supplier.gst_number || ''
    });
    setDialogOpen(true);
  };

  const filteredSuppliers = suppliers.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.contact_person.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6" data-testid="suppliers-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 
            className="text-2xl font-bold text-[#f4f4f5] tracking-tight"
            style={{ fontFamily: 'Manrope, sans-serif' }}
          >
            Suppliers
          </h1>
          <p className="text-[#a1a1aa] text-sm mt-1">Manage your supplier network</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button 
              className="bg-blue-500 hover:bg-blue-600 text-white"
              data-testid="add-supplier-btn"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Supplier
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#121214] border-[#27272a] max-w-lg">
            <DialogHeader>
              <DialogTitle 
                className="text-[#f4f4f5]"
                style={{ fontFamily: 'Manrope, sans-serif' }}
              >
                {editingSupplier ? 'Edit Supplier' : 'Add New Supplier'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[#a1a1aa]">Company Name</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder="BrightTech Imports"
                    required
                    data-testid="supplier-name"
                    className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[#a1a1aa]">Contact Person</Label>
                  <Input
                    value={formData.contact_person}
                    onChange={(e) => setFormData({...formData, contact_person: e.target.value})}
                    placeholder="Rajesh Kumar"
                    required
                    data-testid="supplier-contact"
                    className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[#a1a1aa]">Email</Label>
                  <Input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    placeholder="contact@supplier.com"
                    required
                    data-testid="supplier-email"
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
                    data-testid="supplier-phone"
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
                  data-testid="supplier-address"
                  className="bg-[#09090b] border-[#27272a] text-[#f4f4f5]"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[#a1a1aa]">GST Number (Optional)</Label>
                <Input
                  value={formData.gst_number}
                  onChange={(e) => setFormData({...formData, gst_number: e.target.value})}
                  placeholder="09ABCDE1234F1Z5"
                  data-testid="supplier-gst"
                  className="bg-[#09090b] border-[#27272a] text-[#f4f4f5] font-mono"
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
                  data-testid="supplier-submit"
                >
                  {editingSupplier ? 'Update' : 'Create'} Supplier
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
          placeholder="Search suppliers..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          data-testid="supplier-search"
          className="pl-10 bg-[#121214] border-[#27272a] text-[#f4f4f5] placeholder:text-[#52525b]"
        />
      </div>

      {/* Suppliers Table */}
      <Card className="bg-[#121214] border-[#27272a]">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-[#27272a] hover:bg-transparent">
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Company</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Contact</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Email</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Phone</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">GST</TableHead>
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
              ) : filteredSuppliers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-[#52525b] py-8">
                    <Truck className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    No suppliers found
                  </TableCell>
                </TableRow>
              ) : (
                filteredSuppliers.map((supplier) => (
                  <TableRow 
                    key={supplier.id} 
                    className="border-[#27272a] hover:bg-[#27272a]/30"
                    data-testid={`supplier-row-${supplier.id}`}
                  >
                    <TableCell className="text-[#f4f4f5] font-medium">{supplier.name}</TableCell>
                    <TableCell className="text-[#a1a1aa]">{supplier.contact_person}</TableCell>
                    <TableCell className="text-[#a1a1aa]">{supplier.email}</TableCell>
                    <TableCell className="text-[#a1a1aa]">{supplier.phone}</TableCell>
                    <TableCell 
                      className="font-mono text-sm text-[#a1a1aa]"
                      style={{ fontFamily: 'JetBrains Mono, monospace' }}
                    >
                      {supplier.gst_number || '-'}
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant="outline" 
                        className={supplier.is_active 
                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                          : 'bg-red-500/20 text-red-400 border-red-500/30'
                        }
                      >
                        {supplier.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(supplier)}
                        className="text-[#a1a1aa] hover:text-[#f4f4f5] hover:bg-[#27272a]"
                        data-testid={`edit-supplier-${supplier.id}`}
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

export default Suppliers;
