// Dashboard: kaarobar ka ek nazar mein haal. Data GET /dashboard se aata hai (useGetDashboardQuery):
//   counts    : categories, products, suppliers, customers, users, lowStock (ginti)
//   thisMonth : sales { count, revenue } aur purchases { count, spend }, sab amounts paisa mein
// Sirf completed sales aur received purchases ginti mein aati hain (void/cancelled nahi), mahina UTC ke hisaab se.
// Sale, purchase ya stock badalte hi cache invalidate hota hai aur ye page khud naya data le aata hai.

import { Link } from 'react-router-dom';
import {
  Factory,
  Package,
  Plus,
  RefreshCw,
  ShoppingCart,
  Tags,
  TriangleAlert,
  TrendingUp,
  Truck,
  UserCog,
  Users,
} from 'lucide-react';
import { useGetDashboardQuery } from '../../../api/dashboardApi.js';
import { getErrorMessage } from '../../../api/helpers.js';
import { useAppSelector } from '../../../app/hooks.js';
import PageHeader from '../../../components/common/PageHeader.jsx';
import PermissionGate from '../../../components/common/PermissionGate.jsx';
import StatCard from '../../../components/common/StatCard.jsx';
import Button from '../../../components/ui/Button.jsx';
import EmptyState from '../../../components/ui/EmptyState.jsx';
import Spinner from '../../../components/ui/Spinner.jsx';
import { usePermission } from '../../../hooks/usePermission.js';
import { formatNumber } from '../../../lib/format.js';
import { formatPaisa } from '../../../lib/money.js';
import { selectCurrentUser } from '../../auth/authSlice.js';

// Server mahina UTC mein ginta hai, to label bhi UTC ka (warna mahine ki hadd par label aur numbers alag ho jate)
function currentMonthLabel() {
  return new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

// Sirf dikhane wala hissa: data milne ke baad ka dhancha (alag isliye ke asaani se samajh aaye)
export function DashboardContent({ data }) {
  const { can } = usePermission();
  const { counts, thisMonth } = data;
  const month = currentMonthLabel();

  return (
    <div className="space-y-8">
      {/* Is mahine ka karobar */}
      <section aria-labelledby="month-heading">
        <h2 id="month-heading" className="mb-3 text-sm font-semibold tracking-wide text-slate-500 uppercase">
          This month ({month})
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <StatCard
            icon={TrendingUp}
            label="Sales"
            value={formatPaisa(thisMonth.sales.revenue)}
            hint={`${formatNumber(thisMonth.sales.count)} completed ${thisMonth.sales.count === 1 ? 'sale' : 'sales'}`}
            to="/sales"
          />
          <StatCard
            icon={Truck}
            label="Purchases"
            value={formatPaisa(thisMonth.purchases.spend)}
            hint={`${formatNumber(thisMonth.purchases.count)} received ${thisMonth.purchases.count === 1 ? 'purchase' : 'purchases'}`}
            to="/purchases"
          />
        </div>
      </section>

      {/* Kaarobar ki ginti */}
      <section aria-labelledby="overview-heading">
        <h2 id="overview-heading" className="mb-3 text-sm font-semibold tracking-wide text-slate-500 uppercase">
          Overview
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            icon={TriangleAlert}
            tone={counts.lowStock > 0 ? 'warning' : 'default'}
            label="Low stock products"
            value={formatNumber(counts.lowStock)}
            hint={
              counts.lowStock > 0
                ? 'Stock is at or below the alert level. Tap to review.'
                : 'Everything is well stocked.'
            }
            to="/products?lowStock=true"
          />
          <StatCard icon={Package} label="Active products" value={formatNumber(counts.products)} to="/products" />
          <StatCard icon={Tags} label="Categories" value={formatNumber(counts.categories)} to="/categories" />
          <StatCard icon={Users} label="Customers" value={formatNumber(counts.customers)} to="/customers" />
          <StatCard icon={Factory} label="Suppliers" value={formatNumber(counts.suppliers)} to="/suppliers" />
          {/* Users ka card sirf unko jin ke paas user:read hai (sidebar ki tarah) */}
          {can('user:read') && (
            <StatCard icon={UserCog} label="Active users" value={formatNumber(counts.users)} to="/users" />
          )}
        </div>
      </section>
    </div>
  );
}

export default function DashboardPage() {
  const user = useAppSelector(selectCurrentUser);
  const { data, error, isLoading, isFetching, refetch } = useGetDashboardQuery();

  const actions = (
    <>
      <Button variant="ghost" size="sm" icon={RefreshCw} loading={isFetching && !isLoading} onClick={refetch}>
        Refresh
      </Button>
      <PermissionGate permission="purchase:write">
        <Link to="/purchases/new">
          <Button variant="secondary" icon={Plus}>
            New purchase
          </Button>
        </Link>
      </PermissionGate>
      <PermissionGate permission="sale:write">
        <Link to="/sales/new">
          <Button icon={ShoppingCart}>New sale</Button>
        </Link>
      </PermissionGate>
    </>
  );

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`Welcome back, ${user?.name ?? ''}. Here is how your business is doing.`}
        actions={actions}
      />

      {isLoading && (
        <div className="flex justify-center py-20">
          <Spinner size={32} />
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-slate-200 bg-white">
          <EmptyState
            icon={TriangleAlert}
            title="Could not load the dashboard"
            description={getErrorMessage(error)}
            action={<Button onClick={refetch}>Try again</Button>}
          />
        </div>
      )}

      {data && <DashboardContent data={data} />}
    </>
  );
}
