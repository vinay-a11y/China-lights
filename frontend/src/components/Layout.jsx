import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from './ui/button';
import { ScrollArea } from './ui/scroll-area';
import { Separator } from './ui/separator';
import {
  LayoutDashboard,
  Package,
  Truck,
  Download,
  Warehouse,
  Users,
  ShoppingCart,
  FileText,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Zap
} from 'lucide-react';

const menuItems = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'warehouse', 'sales'] },
  { path: '/products', label: 'Products', icon: Package, roles: ['admin', 'warehouse', 'sales'] },
  { path: '/suppliers', label: 'Suppliers', icon: Truck, roles: ['admin', 'warehouse'] },
  { path: '/imports', label: 'Imports', icon: Download, roles: ['admin', 'warehouse'] },
  { path: '/inventory', label: 'Inventory', icon: Warehouse, roles: ['admin', 'warehouse', 'sales'] },
  { path: '/customers', label: 'Customers', icon: Users, roles: ['admin', 'sales'] },
  { path: '/sales', label: 'Sales Orders', icon: ShoppingCart, roles: ['admin', 'sales'] },
  { path: '/invoices', label: 'Invoices', icon: FileText, roles: ['admin', 'sales'] },
];

const Layout = ({ children }) => {
  const { user, logout, hasRole } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const filteredMenuItems = menuItems.filter(item => hasRole(item.roles));

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'admin': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'warehouse': return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      case 'sales': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      default: return 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30';
    }
  };

  return (
    <div className="flex h-screen bg-[#09090b]">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-[#0c0c0e] border-r border-[#27272a]
        transform transition-transform duration-200 ease-in-out
        lg:translate-x-0 lg:static lg:z-auto
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center gap-3 px-6 py-5 border-b border-[#27272a]">
            <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-blue-500/10 border border-blue-500/20">
              <Zap className="w-5 h-5 text-blue-400" strokeWidth={1.5} />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-[#f4f4f5] tracking-tight" style={{ fontFamily: 'Manrope, sans-serif' }}>
                Lumina ERP
              </h1>
              <p className="text-xs text-[#52525b]">LED Lighting Systems</p>
            </div>
            <button 
              className="ml-auto lg:hidden text-[#a1a1aa] hover:text-[#f4f4f5]"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation */}
          <ScrollArea className="flex-1 py-4">
            <nav className="px-3 space-y-1">
              {filteredMenuItems.map((item) => {
                const isActive = location.pathname === item.path;
                const Icon = item.icon;
                
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setSidebarOpen(false)}
                    data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
                    className={`
                      flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium
                      transition-all duration-150
                      ${isActive 
                        ? 'bg-[#27272a] text-[#f4f4f5]' 
                        : 'text-[#a1a1aa] hover:bg-[#27272a]/50 hover:text-[#f4f4f5]'
                      }
                    `}
                  >
                    <Icon className="w-4 h-4" strokeWidth={1.5} />
                    <span>{item.label}</span>
                    {isActive && <ChevronRight className="w-4 h-4 ml-auto" strokeWidth={1.5} />}
                  </Link>
                );
              })}
            </nav>
          </ScrollArea>

          {/* User section */}
          <div className="p-4 border-t border-[#27272a]">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex items-center justify-center w-9 h-9 rounded-full bg-[#27272a] text-[#f4f4f5] text-sm font-medium">
                {user?.full_name?.charAt(0) || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[#f4f4f5] truncate">
                  {user?.full_name}
                </p>
                <span className={`inline-block px-2 py-0.5 text-xs rounded border ${getRoleBadgeColor(user?.role)}`}>
                  {user?.role}
                </span>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start text-[#a1a1aa] hover:text-[#f4f4f5] hover:bg-[#27272a]"
              onClick={handleLogout}
              data-testid="logout-btn"
            >
              <LogOut className="w-4 h-4 mr-2" strokeWidth={1.5} />
              Sign out
            </Button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="flex items-center gap-4 px-6 py-4 bg-[#0c0c0e] border-b border-[#27272a] lg:hidden">
          <button
            className="text-[#a1a1aa] hover:text-[#f4f4f5]"
            onClick={() => setSidebarOpen(true)}
            data-testid="mobile-menu-btn"
          >
            <Menu className="w-6 h-6" />
          </button>
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-blue-400" strokeWidth={1.5} />
            <span className="font-semibold text-[#f4f4f5]" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Lumina ERP
            </span>
          </div>
        </header>

        {/* Page content */}
        <div className="flex-1 overflow-auto">
          <div className="p-6 md:p-8">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Layout;
