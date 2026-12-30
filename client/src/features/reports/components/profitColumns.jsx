// Table ke common columns (products / categories / customers): units, revenue, cost, profit, margin, estimated.
// first = pehla column (naam). extra = naam ke baad ke khaas columns (jaise customers ki "Sales" ginti).

import { cn } from '../../../lib/cn.js';
import { formatNumber } from '../../../lib/format.js';
import { formatPaisa } from '../../../lib/money.js';

const percent = (value) => (value === null || value === undefined ? '—' : `${value}%`);

export function profitColumns(first, extra = []) {
  return [
    first,
    ...extra,
    { key: 'units', header: 'Units', align: 'right', render: (row) => formatNumber(row.units) },
    { key: 'revenue', header: 'Revenue', align: 'right', render: (row) => formatPaisa(row.revenue) },
    { key: 'cogs', header: 'Cost', align: 'right', render: (row) => formatPaisa(row.cogs) },
    {
      key: 'profit',
      header: 'Profit',
      align: 'right',
      render: (row) => (
        <span className={cn('font-medium', row.profit < 0 ? 'text-red-600' : 'text-emerald-700')}>
          {formatPaisa(row.profit)}
        </span>
      ),
    },
    { key: 'margin', header: 'Margin', align: 'right', render: (row) => percent(row.marginPercent) },
    {
      key: 'estimated',
      header: 'Est. cost',
      align: 'right',
      render: (row) => (row.estimatedSharePercent > 0 ? `${row.estimatedSharePercent}%` : '—'),
    },
  ];
}

// Peela notice: cost ka kuch hissa andaza hai
export function EstimateNotice({ percent: share }) {
  if (!share || share <= 0) return null;
  return (
    <p className="rounded-lg bg-yellow-50 px-3 py-2 text-sm text-yellow-800">
      About {share}% of the revenue here has an estimated cost (older sales, or products without a purchase cost), so
      profit is approximate.
    </p>
  );
}
