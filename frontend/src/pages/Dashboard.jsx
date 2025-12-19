import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Skeleton } from '../components/ui/skeleton';
import {
  Package,
  Truck,
  Users,
  DollarSign,
  AlertTriangle,
  FileText,
  TrendingUp,
  Download
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const StatCard = ({ title, value, icon: Icon, subtitle, trend, color = 'blue' }) => {
  const colorClasses = {
    blue: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
    green: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    amber: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    red: 'text-red-400 bg-red-500/10 border-red-500/20',
  };

  return (
    <Card className="bg-[#121214] border-[#27272a]">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-[#a1a1aa] mb-1">{title}</p>
            <p 
              className="text-2xl font-bold text-[#f4f4f5] tabular-nums"
              style={{ fontFamily: 'JetBrains Mono, monospace' }}
            >
              {value}
            </p>
            {subtitle && (
              <p className="text-xs text-[#52525b] mt-1">{subtitle}</p>
            )}
          </div>
          <div className={`p-3 rounded-lg border ${colorClasses[color]}`}>
            <Icon className="w-5 h-5" strokeWidth={1.5} />
          </div>
        </div>
        {trend && (
          <div className="flex items-center gap-1 mt-3 text-xs">
            <TrendingUp className="w-3 h-3 text-emerald-400" />
            <span className="text-emerald-400">{trend}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API_URL}/dashboard/stats`);
      setStats(response.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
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

  const getStatusBadge = (status) => {
    const statusColors = {
      confirmed: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
      shipped: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      delivered: 'bg-green-500/20 text-green-400 border-green-500/30',
      pending: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
      cancelled: 'bg-red-500/20 text-red-400 border-red-500/30',
    };
    return statusColors[status] || 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30';
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 
            className="text-2xl font-bold text-[#f4f4f5] tracking-tight"
            style={{ fontFamily: 'Manrope, sans-serif' }}
          >
            Dashboard
          </h1>
          <p className="text-[#a1a1aa] text-sm mt-1">Overview of your LED lighting business</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <Skeleton key={i} className="h-32 bg-[#121214]" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="dashboard">
      <div>
        <h1 
          className="text-2xl font-bold text-[#f4f4f5] tracking-tight"
          style={{ fontFamily: 'Manrope, sans-serif' }}
        >
          Dashboard
        </h1>
        <p className="text-[#a1a1aa] text-sm mt-1">Overview of your LED lighting business</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Products"
          value={stats?.total_products || 0}
          icon={Package}
          subtitle="Active SKUs"
          color="blue"
        />
        <StatCard
          title="Suppliers"
          value={stats?.total_suppliers || 0}
          icon={Truck}
          subtitle="Active partners"
          color="green"
        />
        <StatCard
          title="Customers"
          value={stats?.total_customers || 0}
          icon={Users}
          subtitle="Dealers & Direct"
          color="amber"
        />
        <StatCard
          title="Inventory Value"
          value={formatCurrency(stats?.total_inventory_value || 0)}
          icon={DollarSign}
          subtitle="At cost"
          color="blue"
        />
        <StatCard
          title="Monthly Sales"
          value={formatCurrency(stats?.total_sales_this_month || 0)}
          icon={TrendingUp}
          subtitle="This month"
          trend="+12% from last month"
          color="green"
        />
        <StatCard
          title="Pending Invoices"
          value={stats?.pending_invoices || 0}
          icon={FileText}
          subtitle="Awaiting payment"
          color="amber"
        />
        <StatCard
          title="Low Stock Items"
          value={stats?.low_stock_items || 0}
          icon={AlertTriangle}
          subtitle="Below threshold"
          color="red"
        />
        <StatCard
          title="Recent Imports"
          value={stats?.recent_imports?.length || 0}
          icon={Download}
          subtitle="Last 5 shipments"
          color="blue"
        />
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <Card className="bg-[#121214] border-[#27272a]">
          <CardHeader className="pb-3">
            <CardTitle 
              className="text-lg font-semibold text-[#f4f4f5]"
              style={{ fontFamily: 'Manrope, sans-serif' }}
            >
              Recent Orders
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats?.recent_orders?.length > 0 ? (
                stats.recent_orders.map((order) => (
                  <div
                    key={order.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-[#09090b] border border-[#27272a]"
                  >
                    <div>
                      <p 
                        className="text-sm font-medium text-[#f4f4f5]"
                        style={{ fontFamily: 'JetBrains Mono, monospace' }}
                      >
                        {order.order_number}
                      </p>
                      <p className="text-xs text-[#a1a1aa]">{order.customer_name}</p>
                    </div>
                    <div className="text-right">
                      <p 
                        className="text-sm font-medium text-[#f4f4f5] tabular-nums"
                        style={{ fontFamily: 'JetBrains Mono, monospace' }}
                      >
                        {formatCurrency(order.grand_total)}
                      </p>
                      <Badge 
                        variant="outline" 
                        className={`text-xs ${getStatusBadge(order.status)}`}
                      >
                        {order.status}
                      </Badge>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-[#52525b] text-center py-4">No recent orders</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recent Imports */}
        <Card className="bg-[#121214] border-[#27272a]">
          <CardHeader className="pb-3">
            <CardTitle 
              className="text-lg font-semibold text-[#f4f4f5]"
              style={{ fontFamily: 'Manrope, sans-serif' }}
            >
              Recent Imports
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats?.recent_imports?.length > 0 ? (
                stats.recent_imports.map((imp) => (
                  <div
                    key={imp.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-[#09090b] border border-[#27272a]"
                  >
                    <div>
                      <p 
                        className="text-sm font-medium text-[#f4f4f5]"
                        style={{ fontFamily: 'JetBrains Mono, monospace' }}
                      >
                        {imp.invoice_number}
                      </p>
                      <p className="text-xs text-[#a1a1aa]">{imp.supplier_name}</p>
                    </div>
                    <div className="text-right">
                      <p 
                        className="text-sm font-medium text-[#f4f4f5] tabular-nums"
                        style={{ fontFamily: 'JetBrains Mono, monospace' }}
                      >
                        {formatCurrency(imp.total_cost)}
                      </p>
                      <p className="text-xs text-[#52525b]">
                        {new Date(imp.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-[#52525b] text-center py-4">No recent imports</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
