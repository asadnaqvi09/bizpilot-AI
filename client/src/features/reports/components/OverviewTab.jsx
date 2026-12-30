// Overview: KPI cards (pichli barabar range se muqabla), revenue/profit ka chart, aur sab se zyada munafa dene wale 5 products.

import { Boxes, Coins, ShoppingCart, TrendingUp, Truck, Wallet } from 'lucide-react';
import {
  useGetReportOverviewQuery,
  useGetReportTopProductsQuery,
  useGetSalesTrendQuery,
} from '../../../api/reportApi.js';
import StatCard from '../../../components/common/StatCard.jsx';
import Table from '../../../components/ui/Table.jsx';
import { formatNumber } from '../../../lib/format.js';
import { formatPaisa } from '../../../lib/money.js';
import { EstimateNotice, profitColumns } from './profitColumns.jsx';
import ReportState from './ReportState.jsx';
import TrendChart from './TrendChart.jsx';

// "+12.5% vs previous 30 days". Pichli range mein kuch nahi tha to muqabla nahi ho sakta.
function changeText(change, days) {
  if (change === null || change === undefined) return 'No earlier data to compare';
  return `${change > 0 ? '+' : ''}${change}% vs previous ${days} ${days === 1 ? 'day' : 'days'}`;
}

function Kpis({ data }) {
  const { current, changePercent, range } = data;
  const margin = current.marginPercent === null ? '—' : `${current.marginPercent}%`;
  return (
    <div className="space-y-3">
      <EstimateNotice percent={current.estimatedSharePercent} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          icon={TrendingUp}
          label="Revenue"
          value={formatPaisa(current.revenue)}
          hint={changeText(changePercent.revenue, range.days)}
        />
        <StatCard
          icon={Coins}
          label="Gross profit"
          value={formatPaisa(current.grossProfit)}
          hint={`Margin ${margin} · ${changeText(changePercent.grossProfit, range.days)}`}
        />
        <StatCard icon={Wallet} label="Cost of goods sold" value={formatPaisa(current.cogs)} />
        <StatCard
          icon={ShoppingCart}
          label="Sales"
          value={formatNumber(current.salesCount)}
          hint={`Average sale ${formatPaisa(current.averageSale)} · ${changeText(changePercent.salesCount, range.days)}`}
        />
        <StatCard
          icon={Truck}
          label="Purchases"
          value={formatPaisa(current.purchaseSpend)}
          hint={`${formatNumber(current.purchaseCount)} received`}
          to="/purchases"
        />
        <StatCard icon={Boxes} label="Units sold" value={formatNumber(current.unitsSold)} />
      </div>
    </div>
  );
}

export default function OverviewTab({ range }) {
  const overview = useGetReportOverviewQuery(range);
  const trend = useGetSalesTrendQuery(range);
  const top = useGetReportTopProductsQuery({ ...range, sortBy: 'profit', limit: 5 });

  return (
    <div className="space-y-8">
      <ReportState query={overview}>{(data) => <Kpis data={data} />}</ReportState>

      <section aria-labelledby="trend-heading" className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 id="trend-heading" className="mb-4 text-sm font-semibold tracking-wide text-slate-500 uppercase">
          Revenue and profit {trend.data ? `(by ${trend.data.interval})` : ''}
        </h2>
        <ReportState query={trend}>{(data) => <TrendChart rows={data.rows} />}</ReportState>
      </section>

      <section aria-labelledby="top-heading">
        <h2 id="top-heading" className="mb-3 text-sm font-semibold tracking-wide text-slate-500 uppercase">
          Most profitable products
        </h2>
        <ReportState query={top}>
          {(data) => (
            <Table
              columns={profitColumns({ key: 'name', header: 'Product' })}
              rows={data.rows}
              rowKey={(row) => row.productId}
              emptyTitle="No sales in this period"
            />
          )}
        </ReportState>
      </section>
    </div>
  );
}
