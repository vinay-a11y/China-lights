import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import { Search, Warehouse, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const Inventory = () => {
  const [summary, setSummary] = useState([]);
  const [detailed, setDetailed] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchInventory();
  }, []);

  const fetchInventory = async () => {
    try {
      const [summaryRes, detailedRes, lowStockRes] = await Promise.all([
        axios.get(`${API_URL}/inventory`),
        axios.get(`${API_URL}/inventory/detailed`),
        axios.get(`${API_URL}/inventory/low-stock?threshold=10`)
      ]);
      setSummary(summaryRes.data);
      setDetailed(detailedRes.data);
      setLowStock(lowStockRes.data);
    } catch (error) {
      toast.error('Failed to fetch inventory');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(value);
  };

  const getStockBadge = (available) => {
    if (available <= 0) {
      return 'bg-red-500/20 text-red-400 border-red-500/30';
    } else if (available <= 10) {
      return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
    }
    return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
  };

  const filteredSummary = summary.filter(item =>
    item.product_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.product_sku?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredDetailed = detailed.filter(item =>
    item.product_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.product_sku?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.batch_number?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6" data-testid="inventory-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 
            className="text-2xl font-bold text-[#f4f4f5] tracking-tight"
            style={{ fontFamily: 'Manrope, sans-serif' }}
          >
            Inventory
          </h1>
          <p className="text-[#a1a1aa] text-sm mt-1">Track stock levels and batches</p>
        </div>
        {lowStock.length > 0 && (
          <Badge 
            variant="outline" 
            className="bg-amber-500/20 text-amber-400 border-amber-500/30 px-3 py-1"
          >
            <AlertTriangle className="w-4 h-4 mr-2" />
            {lowStock.length} Low Stock Items
          </Badge>
        )}
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#52525b]" />
        <Input
          placeholder="Search inventory..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          data-testid="inventory-search"
          className="pl-10 bg-[#121214] border-[#27272a] text-[#f4f4f5] placeholder:text-[#52525b]"
        />
      </div>

      <Tabs defaultValue="summary" className="space-y-4">
        <TabsList className="bg-[#121214] border border-[#27272a]">
          <TabsTrigger 
            value="summary" 
            className="data-[state=active]:bg-[#27272a] data-[state=active]:text-[#f4f4f5]"
          >
            Summary
          </TabsTrigger>
          <TabsTrigger 
            value="batches"
            className="data-[state=active]:bg-[#27272a] data-[state=active]:text-[#f4f4f5]"
          >
            Batches
          </TabsTrigger>
          <TabsTrigger 
            value="low-stock"
            className="data-[state=active]:bg-[#27272a] data-[state=active]:text-[#f4f4f5]"
          >
            Low Stock
          </TabsTrigger>
        </TabsList>

        {/* Summary Tab */}
        <TabsContent value="summary">
          <Card className="bg-[#121214] border-[#27272a]">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-[#27272a] hover:bg-transparent">
                    <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">SKU</TableHead>
                    <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Product</TableHead>
                    <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium text-right">Total</TableHead>
                    <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium text-right">Available</TableHead>
                    <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium text-right">Reserved</TableHead>
                    <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium text-right">Avg Cost</TableHead>
                    <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-[#52525b] py-8">
                        Loading...
                      </TableCell>
                    </TableRow>
                  ) : filteredSummary.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-[#52525b] py-8">
                        <Warehouse className="w-12 h-12 mx-auto mb-2 opacity-50" />
                        No inventory found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredSummary.map((item) => (
                      <TableRow 
                        key={item.product_id} 
                        className="border-[#27272a] hover:bg-[#27272a]/30"
                      >
                        <TableCell 
                          className="font-mono text-sm text-blue-400"
                          style={{ fontFamily: 'JetBrains Mono, monospace' }}
                        >
                          {item.product_sku}
                        </TableCell>
                        <TableCell className="text-[#f4f4f5]">{item.product_name}</TableCell>
                        <TableCell className="text-right text-[#a1a1aa] tabular-nums">{item.total_quantity}</TableCell>
                        <TableCell className="text-right text-[#f4f4f5] font-medium tabular-nums">{item.available_quantity}</TableCell>
                        <TableCell className="text-right text-[#a1a1aa] tabular-nums">{item.reserved_quantity}</TableCell>
                        <TableCell 
                          className="text-right tabular-nums text-[#a1a1aa]"
                          style={{ fontFamily: 'JetBrains Mono, monospace' }}
                        >
                          {formatCurrency(item.avg_unit_cost)}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={getStockBadge(item.available_quantity)}>
                            {item.available_quantity <= 0 ? 'Out of Stock' : 
                             item.available_quantity <= 10 ? 'Low Stock' : 'In Stock'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Batches Tab */}
        <TabsContent value="batches">
          <Card className="bg-[#121214] border-[#27272a]">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-[#27272a] hover:bg-transparent">
                    <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Batch</TableHead>
                    <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">SKU</TableHead>
                    <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Product</TableHead>
                    <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium text-right">Original</TableHead>
                    <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium text-right">Available</TableHead>
                    <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium text-right">Unit Cost</TableHead>
                    <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-[#52525b] py-8">
                        Loading...
                      </TableCell>
                    </TableRow>
                  ) : filteredDetailed.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-[#52525b] py-8">
                        <Warehouse className="w-12 h-12 mx-auto mb-2 opacity-50" />
                        No batches found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredDetailed.map((item) => (
                      <TableRow 
                        key={item.id} 
                        className="border-[#27272a] hover:bg-[#27272a]/30"
                      >
                        <TableCell 
                          className="font-mono text-sm text-[#f4f4f5]"
                          style={{ fontFamily: 'JetBrains Mono, monospace' }}
                        >
                          {item.batch_number}
                        </TableCell>
                        <TableCell 
                          className="font-mono text-sm text-blue-400"
                          style={{ fontFamily: 'JetBrains Mono, monospace' }}
                        >
                          {item.product_sku}
                        </TableCell>
                        <TableCell className="text-[#f4f4f5]">{item.product_name}</TableCell>
                        <TableCell className="text-right text-[#a1a1aa] tabular-nums">{item.quantity}</TableCell>
                        <TableCell className="text-right text-[#f4f4f5] font-medium tabular-nums">{item.available_quantity}</TableCell>
                        <TableCell 
                          className="text-right tabular-nums text-[#a1a1aa]"
                          style={{ fontFamily: 'JetBrains Mono, monospace' }}
                        >
                          {formatCurrency(item.unit_cost)}
                        </TableCell>
                        <TableCell className="text-[#a1a1aa]">
                          {new Date(item.created_at).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Low Stock Tab */}
        <TabsContent value="low-stock">
          <Card className="bg-[#121214] border-[#27272a]">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-[#27272a] hover:bg-transparent">
                    <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">SKU</TableHead>
                    <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Product</TableHead>
                    <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium text-right">Available</TableHead>
                    <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-[#52525b] py-8">
                        Loading...
                      </TableCell>
                    </TableRow>
                  ) : lowStock.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-[#52525b] py-8">
                        <Warehouse className="w-12 h-12 mx-auto mb-2 opacity-50" />
                        All items are adequately stocked
                      </TableCell>
                    </TableRow>
                  ) : (
                    lowStock.map((item) => (
                      <TableRow 
                        key={item.product_id} 
                        className="border-[#27272a] hover:bg-[#27272a]/30"
                      >
                        <TableCell 
                          className="font-mono text-sm text-blue-400"
                          style={{ fontFamily: 'JetBrains Mono, monospace' }}
                        >
                          {item.product_sku}
                        </TableCell>
                        <TableCell className="text-[#f4f4f5]">{item.product_name}</TableCell>
                        <TableCell className="text-right text-amber-400 font-medium tabular-nums">
                          {item.available_quantity}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={getStockBadge(item.available_quantity)}>
                            {item.available_quantity <= 0 ? 'Out of Stock' : 'Low Stock'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Inventory;
