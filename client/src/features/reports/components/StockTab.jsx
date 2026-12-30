// Stock tab: maujooda stock ki qeemat (cost par aur bechne ki qeemat par). Tareekh ki range yahan nahi lagti.

import { Boxes, Coins, TriangleAlert, Wallet } from 'lucide-react';
import { useGetStockValuationQuery } from '../../../api/reportApi.js';
import StatCard from '../../../components/common/StatCard.jsx';
import Table from '../../../components/ui/Table.jsx';
import { formatNumber } from '../../../lib/format.js';
import { formatPaisa } from '../../../lib/money.js';
import ReportState from './ReportState.jsx';

const columns = [
  { key: 'name', header: 'Category' },
  { key: 'products', header: 'Products', align: 'right', render: (row) => formatNumber(row.products) },
  { key: 'units', header: 'Units', align: 'right', render: (row) => formatNumber(row.units) },
  { key: 'costValue', header: 'Value at cost', align: 'right', render: (row) => formatPaisa(row.costValue) },
  { key: 'retailValue', header: 'Value at retail', align: 'right', render: (row) => formatPaisa(row.retailValue) },
];

export default function StockTab() {
  const query = useGetStockValuationQuery();
  return (
    <ReportState query={query}>
      {({ totals, byCategory }) => (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard icon={Wallet} label="Stock value (cost)" value={formatPaisa(totals.costValue)} />
            <StatCard icon={Coins} label="Stock value (retail)" value={formatPaisa(totals.retailValue)} />
            <StatCard
              icon={Boxes}
              label="Potential profit"
              value={formatPaisa(totals.potentialProfit)}
              hint={`${formatNumber(totals.units)} units in ${formatNumber(totals.products)} products`}
            />
            <StatCard
              icon={TriangleAlert}
              tone={totals.productsWithoutCost > 0 ? 'warning' : 'default'}
              label="In stock, no cost price"
              value={formatNumber(totals.productsWithoutCost)}
              hint={
                totals.productsWithoutCost > 0 ? 'Their cost is counted as zero.' : 'All stocked products have a cost.'
              }
              to={totals.productsWithoutCost > 0 ? '/products' : undefined}
            />
          </div>
          <Table
            columns={columns}
            rows={byCategory}
            rowKey={(row) => String(row.categoryId)}
            emptyTitle="No products yet"
          />
        </div>
      )}
    </ReportState>
  );
}
