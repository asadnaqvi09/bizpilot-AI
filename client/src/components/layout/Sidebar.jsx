// Left menu. Har item ke saath ek permission hai: jo user ke paas na ho wo item (aur khali group) dikhta hi nahi.
// Badi screen par hamesha nazar aata hai; chhoti screen par hamburger se khulta hai (open/onClose AppLayout deta hai).
// Naya page add karna ho to neeche GROUPS mein ek line, aur app/router.jsx mein route.

import { NavLink } from 'react-router-dom';
import {
  Bot,
  BellRing,
  Building2,
  ChartColumn,
  Factory,
  FileText,
  LayoutDashboard,
  Package,
  PackageSearch,
  ScanText,
  ScrollText,
  ShoppingCart,
  Tags,
  Truck,
  UserCog,
  Users,
  Warehouse,
} from 'lucide-react';
import { usePermission } from '../../hooks/usePermission.js';
import { cn } from '../../lib/cn.js';

const GROUPS = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', to: '/', icon: LayoutDashboard, permission: 'dashboard:read', end: true },
      { label: 'Reports', to: '/reports', icon: ChartColumn, permission: 'report:read' },
      { label: 'Forecast', to: '/forecast', icon: PackageSearch, permission: 'forecast:read' },
      { label: 'Alerts', to: '/alerts', icon: BellRing, permission: 'anomaly:read' },
    ],
  },
  {
    label: 'AI',
    items: [
      { label: 'AI Assistant', to: '/assistant', icon: Bot, permission: 'ai:use' },
      { label: 'Documents', to: '/documents', icon: FileText, permission: 'document:read' },
    ],
  },
  {
    label: 'Transactions',
    items: [
      { label: 'Sales', to: '/sales', icon: ShoppingCart, permission: 'sale:read' },
      { label: 'Purchases', to: '/purchases', icon: Truck, permission: 'purchase:read' },
      { label: 'Invoice scan', to: '/invoices', icon: ScanText, permission: 'invoice:read' },
    ],
  },
  {
    label: 'Catalog',
    items: [
      { label: 'Products', to: '/products', icon: Package, permission: 'product:read' },
      { label: 'Categories', to: '/categories', icon: Tags, permission: 'category:read' },
      { label: 'Inventory', to: '/inventory', icon: Warehouse, permission: 'inventory:read' },
    ],
  },
  {
    label: 'Contacts',
    items: [
      { label: 'Customers', to: '/customers', icon: Users, permission: 'customer:read' },
      { label: 'Suppliers', to: '/suppliers', icon: Factory, permission: 'supplier:read' },
    ],
  },
  {
    label: 'Admin',
    items: [
      { label: 'Users', to: '/users', icon: UserCog, permission: 'user:read' },
      { label: 'Audit log', to: '/audit', icon: ScrollText, permission: 'audit:read' },
      { label: 'Organization', to: '/organization', icon: Building2, permission: 'organization:read' },
    ],
  },
];

export default function Sidebar({ open, onClose }) {
  const { can } = usePermission();

  // Sirf wohi items jin ki permission ho; khali group poora hata do
  const visibleGroups = GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => can(item.permission)),
  })).filter((group) => group.items.length > 0);

  return (
    <>
      {/* Chhoti screen par menu khulne par peeche ka dhundhla parda: click se band */}
      {open && <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={onClose} aria-hidden="true" />}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform',
          'lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 shrink-0 items-center gap-2 border-b border-slate-200 px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 font-bold text-white">B</div>
          <span className="text-lg font-semibold text-slate-900">BizPilot AI</span>
        </div>

        <nav aria-label="Main" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {visibleGroups.map((group) => (
            <div key={group.label}>
              <p className="mb-1 px-2 text-xs font-semibold tracking-wide text-slate-400 uppercase">{group.label}</p>
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={onClose}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-lg px-2 py-2 text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-brand-50 text-brand-700'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                        )
                      }
                    >
                      <item.icon size={18} aria-hidden="true" />
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
