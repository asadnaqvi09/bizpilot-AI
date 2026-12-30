// Dashboard: kaarobar ka ek nazar mein haal. Data GET /dashboard se aata hai (useGetDashboardQuery):
//   counts    : categories, products, suppliers, customers, users, lowStock (ginti)
//   thisMonth : sales { count, revenue }, purchases { count, spend }, aur profit { revenue, cogs, grossProfit, marginPercent,
//               estimatedSharePercent } (profit sirf 'report:read' wale ko aata hai), sab amounts paisa mein
// Sirf completed sales aur received purchases ginti mein aati hain (void/cancelled nahi), mahina business ke timezone ke hisaab se.
// Profit wale ko pichle 14 din ka revenue/profit chart bhi dikhta hai (reports ka sales-trend).
// Sale, purchase ya stock badalte hi cache invalidate hota hai aur ye page khud naya data le aata hai.

import { Link } from 'react-router-dom';
import {
  BellRing,
  Coins,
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
import { useGetAnomalySummaryQuery } from '../../../api/anomalyApi.js';
import { useGetDashboardQuery } from '../../../api/dashboardApi.js';
import { useGetSalesTrendQuery } from '../../../api/reportApi.js';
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
import { addDays, todayIn } from '../../../lib/reportRange.js';
import { selectCurrentUser, selectOrganization } from '../../auth/authSlice.js';
import TrendChart from '../../reports/components/TrendChart.jsx';

// Server mahina business ke timezone mein ginta hai, to label bhi usi ka (warna mahine ki hadd par label aur numbers alag ho jate)
function currentMonthLabel(timeZone) {
  return new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone });
}

// Pichle 14 din ka revenue/profit chart. Sirf wo dikhate hain jin ka profit data aaya (report:read).
function ProfitTrend({ timeZone }) {
  const today = todayIn(timeZone);
  const { data } = useGetSalesTrendQuery({ fromDate: addDays(today, -13), toDate: today });
  if (!data) return null;
  return (
    <section aria-labelledby="trend-heading" className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 id="trend-heading" className="text-sm font-semibold tracking-wide text-slate-500 uppercase">
          Last 14 days
        </h2>
        <Link to="/reports" className="text-sm font-medium text-brand-600 hover:text-brand-700">
          Full reports
        </Link>
      </div>
      <TrendChart rows={data.rows} height={140} />
    </section>
  );
}

// Khule alerts ka card (sirf 'anomaly:read' wale ko). Critical hon to peela rang aur ginti hint mein.
function AlertsStat() {
  const { data } = useGetAnomalySummaryQuery();
  if (!data) return null;
  return (
    <StatCard
      icon={BellRing}
      tone={data.open > 0 ? 'warning' : 'default'}
      label="Open alerts"
      value={formatNumber(data.open)}
      hint={
        data.open === 0
          ? 'Nothing unusual found.'
          : data.critical > 0
            ? `${formatNumber(data.critical)} critical. Tap to review.`
            : 'Tap to review.'
      }
      to="/alerts"
    />
  );
}

// Sirf dikhane wala hissa: data milne ke baad ka dhancha (alag isliye ke asaani se samajh aaye)
export function DashboardContent({ data }) {
  const { can } = usePermission();
  const organization = useAppSelector(selectOrganization);
  const timeZone = organization?.timezone ?? 'UTC';
  const { counts, thisMonth } = data;
  const { profit } = thisMonth; // sirf report:read wale ko milta hai
  const month = currentMonthLabel(timeZone);

  return (
    <div className="space-y-8">
      {/* Is mahine ka karobar */}
      <section aria-labelledby="month-heading">
        <h2 id="month-heading" className="mb-3 text-sm font-semibold tracking-wide text-slate-500 uppercase">
          This month ({month})
        </h2>
        <div className={profit ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3' : 'grid gap-4 sm:grid-cols-2'}>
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
          {profit && (
            <StatCard
              icon={Coins}
              tone={profit.estimatedSharePercent > 10 ? 'warning' : 'default'}
              label="Gross profit"
              value={formatPaisa(profit.grossProfit)}
              hint={
                (profit.marginPercent === null ? 'No margin yet' : `Margin ${profit.marginPercent}%`) +
                (profit.estimatedSharePercent > 10 ? ` · ${profit.estimatedSharePercent}% of cost is estimated` : '')
              }
              to="/reports"
            />
          )}
        </div>
        {profit && (
          <div className="mt-4">
            <ProfitTrend timeZone={timeZone} />
          </div>
        )}
      </section>

      {/* Kaarobar ki ginti */}
      <section aria-labelledby="overview-heading">
        <h2 id="overview-heading" className="mb-3 text-sm font-semibold tracking-wide text-slate-500 uppercase">
          Overview
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {can('anomaly:read') && <AlertsStat />}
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
