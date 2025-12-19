import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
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
import { Eye, FileText, Printer } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const Invoices = () => {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    fetchInvoices();
  }, []);

  const fetchInvoices = async () => {
    try {
      const response = await axios.get(`${API_URL}/invoices`);
      setInvoices(response.data);
    } catch (error) {
      toast.error('Failed to fetch invoices');
    } finally {
      setLoading(false);
    }
  };

  const updatePaymentStatus = async (invoiceId, status) => {
    try {
      await axios.put(`${API_URL}/invoices/${invoiceId}/payment-status?payment_status=${status}`);
      toast.success('Payment status updated');
      fetchInvoices();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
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
      pending: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
      paid: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
      partial: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      overdue: 'bg-red-500/20 text-red-400 border-red-500/30',
    };
    return colors[status] || 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30';
  };

  const filteredInvoices = statusFilter === 'all' 
    ? invoices 
    : invoices.filter(inv => inv.payment_status === statusFilter);

  const printInvoice = (invoice) => {
    const printWindow = window.open('', '_blank');
    const content = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Invoice ${invoice.invoice_number}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; }
          .header { text-align: center; margin-bottom: 40px; }
          .header h1 { color: #3b82f6; margin-bottom: 5px; }
          .details { display: flex; justify-content: space-between; margin-bottom: 30px; }
          .details div { flex: 1; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
          th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
          th { background: #f5f5f5; }
          .totals { text-align: right; }
          .totals div { margin: 5px 0; }
          .grand-total { font-size: 1.2em; font-weight: bold; margin-top: 10px; padding-top: 10px; border-top: 2px solid #000; }
          @media print { body { padding: 20px; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>LUMINA ERP</h1>
          <p>LED Lighting Systems</p>
          <h2>TAX INVOICE</h2>
        </div>
        <div class="details">
          <div>
            <strong>Invoice To:</strong><br>
            ${invoice.customer_name}<br>
            ${invoice.customer_address}<br>
            ${invoice.customer_gst ? `GSTIN: ${invoice.customer_gst}` : ''}
          </div>
          <div style="text-align: right;">
            <strong>Invoice #:</strong> ${invoice.invoice_number}<br>
            <strong>Date:</strong> ${formatDate(invoice.invoice_date)}<br>
            <strong>Due Date:</strong> ${formatDate(invoice.due_date)}<br>
            <strong>Order #:</strong> ${invoice.order_number}
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th>SKU</th>
              <th>Description</th>
              <th>Qty</th>
              <th>Unit Price</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            ${invoice.items?.map(item => `
              <tr>
                <td>${item.product_sku}</td>
                <td>${item.product_name}</td>
                <td>${item.quantity}</td>
                <td>${formatCurrency(item.unit_price)}</td>
                <td>${formatCurrency(item.subtotal)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div class="totals">
          <div><strong>Subtotal:</strong> ${formatCurrency(invoice.subtotal)}</div>
          <div><strong>CGST (${invoice.cgst_percent}%):</strong> ${formatCurrency(invoice.cgst_amount)}</div>
          <div><strong>SGST (${invoice.sgst_percent}%):</strong> ${formatCurrency(invoice.sgst_amount)}</div>
          <div class="grand-total"><strong>Grand Total:</strong> ${formatCurrency(invoice.grand_total)}</div>
        </div>
        <script>window.onload = function() { window.print(); }</script>
      </body>
      </html>
    `;
    printWindow.document.write(content);
    printWindow.document.close();
  };

  return (
    <div className="space-y-6" data-testid="invoices-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 
            className="text-2xl font-bold text-[#f4f4f5] tracking-tight"
            style={{ fontFamily: 'Manrope, sans-serif' }}
          >
            Invoices
          </h1>
          <p className="text-[#a1a1aa] text-sm mt-1">GST-ready tax invoices</p>
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40 bg-[#121214] border-[#27272a] text-[#f4f4f5]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent className="bg-[#121214] border-[#27272a]">
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
            <SelectItem value="partial">Partial</SelectItem>
            <SelectItem value="overdue">Overdue</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* View Invoice Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="bg-[#121214] border-[#27272a] max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-[#f4f4f5]" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Invoice Details
            </DialogTitle>
          </DialogHeader>
          {selectedInvoice && (
            <div className="space-y-6">
              {/* Invoice Header */}
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-lg font-semibold text-[#f4f4f5]">LUMINA ERP</h3>
                  <p className="text-sm text-[#a1a1aa]">LED Lighting Systems</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-blue-400 font-mono">{selectedInvoice.invoice_number}</p>
                  <Badge variant="outline" className={getStatusBadge(selectedInvoice.payment_status)}>
                    {selectedInvoice.payment_status}
                  </Badge>
                </div>
              </div>

              {/* Customer & Dates */}
              <div className="grid grid-cols-2 gap-6 p-4 bg-[#09090b] rounded-lg border border-[#27272a]">
                <div>
                  <p className="text-xs text-[#52525b] uppercase tracking-wider mb-1">Bill To</p>
                  <p className="text-[#f4f4f5] font-medium">{selectedInvoice.customer_name}</p>
                  <p className="text-sm text-[#a1a1aa]">{selectedInvoice.customer_address}</p>
                  {selectedInvoice.customer_gst && (
                    <p className="text-sm text-[#a1a1aa] font-mono mt-1">
                      GSTIN: {selectedInvoice.customer_gst}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <div className="mb-2">
                    <p className="text-xs text-[#52525b]">Invoice Date</p>
                    <p className="text-[#f4f4f5]">{formatDate(selectedInvoice.invoice_date)}</p>
                  </div>
                  <div className="mb-2">
                    <p className="text-xs text-[#52525b]">Due Date</p>
                    <p className="text-[#f4f4f5]">{formatDate(selectedInvoice.due_date)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#52525b]">Order #</p>
                    <p className="text-[#f4f4f5] font-mono">{selectedInvoice.order_number}</p>
                  </div>
                </div>
              </div>

              {/* Items Table */}
              <div className="border border-[#27272a] rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="border-[#27272a] bg-[#09090b]">
                      <TableHead className="text-[#a1a1aa]">SKU</TableHead>
                      <TableHead className="text-[#a1a1aa]">Description</TableHead>
                      <TableHead className="text-[#a1a1aa] text-right">Qty</TableHead>
                      <TableHead className="text-[#a1a1aa] text-right">Unit Price</TableHead>
                      <TableHead className="text-[#a1a1aa] text-right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedInvoice.items?.map((item, idx) => (
                      <TableRow key={idx} className="border-[#27272a]">
                        <TableCell className="font-mono text-sm text-blue-400">{item.product_sku}</TableCell>
                        <TableCell className="text-[#f4f4f5]">{item.product_name}</TableCell>
                        <TableCell className="text-right text-[#a1a1aa]">{item.quantity}</TableCell>
                        <TableCell className="text-right text-[#a1a1aa] font-mono">
                          {formatCurrency(item.unit_price)}
                        </TableCell>
                        <TableCell className="text-right text-[#f4f4f5] font-mono">
                          {formatCurrency(item.subtotal)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Totals */}
              <div className="flex justify-end">
                <div className="w-64 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#a1a1aa]">Subtotal</span>
                    <span className="text-[#f4f4f5] font-mono">{formatCurrency(selectedInvoice.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#a1a1aa]">CGST ({selectedInvoice.cgst_percent}%)</span>
                    <span className="text-[#f4f4f5] font-mono">{formatCurrency(selectedInvoice.cgst_amount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#a1a1aa]">SGST ({selectedInvoice.sgst_percent}%)</span>
                    <span className="text-[#f4f4f5] font-mono">{formatCurrency(selectedInvoice.sgst_amount)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#27272a] text-base font-semibold">
                    <span className="text-[#f4f4f5]">Grand Total</span>
                    <span className="text-[#f4f4f5] font-mono">{formatCurrency(selectedInvoice.grand_total)}</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-between pt-4 border-t border-[#27272a]">
                <Select 
                  value={selectedInvoice.payment_status}
                  onValueChange={(value) => {
                    updatePaymentStatus(selectedInvoice.id, value);
                    setSelectedInvoice({...selectedInvoice, payment_status: value});
                  }}
                >
                  <SelectTrigger className="w-40 bg-[#09090b] border-[#27272a] text-[#f4f4f5]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#121214] border-[#27272a]">
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="partial">Partial</SelectItem>
                    <SelectItem value="overdue">Overdue</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  onClick={() => printInvoice(selectedInvoice)}
                  className="bg-blue-500 hover:bg-blue-600 text-white"
                >
                  <Printer className="w-4 h-4 mr-2" />
                  Print Invoice
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Invoices Table */}
      <Card className="bg-[#121214] border-[#27272a]">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-[#27272a] hover:bg-transparent">
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Invoice #</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Customer</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Date</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Due Date</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium text-right">Subtotal</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium text-right">Tax</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium text-right">Total</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium">Status</TableHead>
                <TableHead className="text-[#a1a1aa] text-xs uppercase tracking-wider font-medium text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center text-[#52525b] py-8">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : filteredInvoices.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center text-[#52525b] py-8">
                    <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    No invoices found
                  </TableCell>
                </TableRow>
              ) : (
                filteredInvoices.map((invoice) => (
                  <TableRow 
                    key={invoice.id} 
                    className="border-[#27272a] hover:bg-[#27272a]/30"
                    data-testid={`invoice-row-${invoice.id}`}
                  >
                    <TableCell 
                      className="font-mono text-sm text-[#f4f4f5]"
                      style={{ fontFamily: 'JetBrains Mono, monospace' }}
                    >
                      {invoice.invoice_number}
                    </TableCell>
                    <TableCell className="text-[#f4f4f5]">{invoice.customer_name}</TableCell>
                    <TableCell className="text-[#a1a1aa]">{formatDate(invoice.invoice_date)}</TableCell>
                    <TableCell className="text-[#a1a1aa]">{formatDate(invoice.due_date)}</TableCell>
                    <TableCell 
                      className="text-right tabular-nums text-[#a1a1aa]"
                      style={{ fontFamily: 'JetBrains Mono, monospace' }}
                    >
                      {formatCurrency(invoice.subtotal)}
                    </TableCell>
                    <TableCell 
                      className="text-right tabular-nums text-[#a1a1aa]"
                      style={{ fontFamily: 'JetBrains Mono, monospace' }}
                    >
                      {formatCurrency(invoice.cgst_amount + invoice.sgst_amount)}
                    </TableCell>
                    <TableCell 
                      className="text-right tabular-nums text-[#f4f4f5] font-medium"
                      style={{ fontFamily: 'JetBrains Mono, monospace' }}
                    >
                      {formatCurrency(invoice.grand_total)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={getStatusBadge(invoice.payment_status)}>
                        {invoice.payment_status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedInvoice(invoice);
                            setViewDialogOpen(true);
                          }}
                          className="text-[#a1a1aa] hover:text-[#f4f4f5] hover:bg-[#27272a]"
                          data-testid={`view-invoice-${invoice.id}`}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => printInvoice(invoice)}
                          className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/20"
                          data-testid={`print-invoice-${invoice.id}`}
                        >
                          <Printer className="w-4 h-4" />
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

export default Invoices;
