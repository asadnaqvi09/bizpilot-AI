// Profit ke tools: khulasa aur sab se munafa dene wale products. Sirf 'report:read' wale role ko nazar aate hain.

import { z } from 'zod';
import { computeTopProducts, computeTotals } from '../../modules/reports/reports.service.js';
import { dateInput, dateRange, limitInput, rs } from './utils.tools.js';

const ESTIMATE_NOTE =
  'Part of the cost is an estimate (older sales or products without a purchase cost), so profit is approximate.';

export const reportTools = [
  {
    name: 'get_profit_summary',
    description:
      'Revenue, cost of goods sold, gross profit and margin for completed sales in a date range. Cost is the cost saved with each sale.',
    permission: 'report:read',
    input: z.object(dateInput),
    async handler({ orgId, settings }, input) {
      const { start, end, from, to } = dateRange(input, settings.timezone);
      const totals = await computeTotals(orgId, start, end);
      return {
        from,
        to,
        completedSales: totals.salesCount,
        revenueAmount: rs(totals.revenue),
        costOfGoodsAmount: rs(totals.cogs),
        grossProfitAmount: rs(totals.grossProfit),
        marginPercent: totals.marginPercent,
        estimatedCostSharePercent: totals.estimatedSharePercent,
        ...(totals.estimatedSharePercent > 10 ? { note: ESTIMATE_NOTE } : {}),
      };
    },
  },

  {
    name: 'get_most_profitable_products',
    description: 'Products ranked by gross profit (revenue minus cost) in a date range, with margin.',
    permission: 'report:read',
    input: z.object({ ...dateInput, limit: limitInput() }),
    async handler({ orgId, settings }, input) {
      const { start, end, from, to } = dateRange(input, settings.timezone);
      const rows = await computeTopProducts(orgId, start, end, 'profit', input.limit);
      return {
        from,
        to,
        products: rows.map((row) => ({
          name: row.name,
          quantitySold: row.units,
          revenueAmount: rs(row.revenue),
          grossProfitAmount: rs(row.profit),
          marginPercent: row.marginPercent,
          estimatedCostSharePercent: row.estimatedSharePercent,
        })),
      };
    },
  },
];
