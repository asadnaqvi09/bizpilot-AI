// Revenue aur profit ka bar chart (koi chart library nahi, sirf CSS). Har bar = ek din (ya mahina):
// halka neela bar = revenue, us ke andar hara hissa = profit. Bar par mouse rakhne se (title) poori tafseel aati hai.
// Reports page aur Dashboard dono istemal karte hain.

import { formatPaisa } from '../../../lib/money.js';

export default function TrendChart({ rows, height = 192 }) {
  const max = Math.max(1, ...rows.map((row) => row.revenue));
  const total = rows.reduce((sum, row) => sum + row.revenue, 0);

  if (total === 0) {
    return <p className="py-10 text-center text-sm text-slate-500">No sales in this period.</p>;
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
        <span>Highest: {formatPaisa(max)}</span>
        <span className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-brand-500/30" aria-hidden="true" /> Revenue
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-500" aria-hidden="true" /> Profit
          </span>
        </span>
      </div>

      <div
        role="img"
        aria-label={`Revenue and profit for ${rows.length} periods, total revenue ${formatPaisa(total)}`}
        className="flex items-end gap-px border-b border-slate-200"
        style={{ height }}
      >
        {rows.map((row) => {
          const revenuePercent = row.revenue > 0 ? Math.max((row.revenue / max) * 100, 2) : 0;
          const profitPercent = row.profit > 0 && row.revenue > 0 ? Math.min((row.profit / row.revenue) * 100, 100) : 0;
          return (
            <div
              key={row.period}
              title={`${row.period}\nRevenue: ${formatPaisa(row.revenue)}\nProfit: ${formatPaisa(row.profit)}\nSales: ${row.sales}`}
              className="flex h-full flex-1 items-end"
            >
              <div className="relative w-full rounded-t-sm bg-brand-500/30" style={{ height: `${revenuePercent}%` }}>
                <div
                  className="absolute inset-x-0 bottom-0 rounded-t-sm bg-emerald-500"
                  style={{ height: `${profitPercent}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-1 flex justify-between text-xs text-slate-500">
        <span>{rows[0]?.period}</span>
        <span>{rows[rows.length - 1]?.period}</span>
      </div>
    </div>
  );
}
