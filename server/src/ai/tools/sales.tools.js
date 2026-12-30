// Sales ke tools: khulasa, sab se zyada bikne wale products, haal ki sales.

import { z } from 'zod';
import { Sale } from '../../modules/sales/sale.model.js';
import { dateInput, dateRange, limitInput, rs, toObjectId } from './utils.tools.js';

export const salesTools = [
  {
    name: 'get_sales_summary',
    description:
      'Completed sales in a date range: number of sales, total revenue, average sale, voided count, and a per-day (or per-month for long ranges) breakdown.',
    permission: 'sale:read',
    input: z.object(dateInput),
    async handler({ orgId, settings }, input) {
      const { start, end, from, to, days } = dateRange(input, settings.timezone);
      const base = { orgId: toObjectId(orgId), createdAt: { $gte: start, $lt: end } };
      const format = days <= 31 ? '%Y-%m-%d' : '%Y-%m';

      const [totals, breakdown, voided] = await Promise.all([
        Sale.aggregate([
          { $match: { ...base, status: 'completed' } },
          { $group: { _id: null, count: { $sum: 1 }, revenue: { $sum: '$total' } } },
        ]),
        Sale.aggregate([
          { $match: { ...base, status: 'completed' } },
          {
            $group: {
              _id: { $dateToString: { format, date: '$createdAt', timezone: settings.timezone } },
              count: { $sum: 1 },
              revenue: { $sum: '$total' },
            },
          },
          { $sort: { _id: 1 } },
        ]),
        Sale.countDocuments({ ...base, status: 'void' }),
      ]);

      const count = totals[0]?.count ?? 0;
      const revenue = totals[0]?.revenue ?? 0;
      return {
        from,
        to,
        completedSales: count,
        revenueAmount: rs(revenue),
        averageSaleAmount: count ? rs(revenue / count) : 0,
        voidedSales: voided,
        breakdown: breakdown.map((b) => ({ period: b._id, sales: b.count, revenueAmount: rs(b.revenue) })),
      };
    },
  },

  {
    name: 'get_top_products',
    description: 'Best-selling products in a date range, ranked by revenue or by quantity sold.',
    permission: 'sale:read',
    input: z.object({
      ...dateInput,
      sortBy: z.enum(['revenue', 'quantity']).default('revenue'),
      limit: limitInput(),
    }),
    async handler({ orgId, settings }, input) {
      const { start, end, from, to } = dateRange(input, settings.timezone);
      const rows = await Sale.aggregate([
        {
          $match: {
            orgId: toObjectId(orgId),
            status: 'completed',
            createdAt: { $gte: start, $lt: end },
          },
        },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.productId',
            name: { $last: '$items.name' },
            quantity: { $sum: '$items.quantity' },
            revenue: { $sum: '$items.lineTotal' },
          },
        },
        { $sort: { [input.sortBy]: -1 } },
        { $limit: input.limit },
      ]);
      return {
        from,
        to,
        rankedBy: input.sortBy,
        products: rows.map((r) => ({
          name: r.name,
          quantitySold: r.quantity,
          revenueAmount: rs(r.revenue),
        })),
      };
    },
  },

  {
    name: 'get_recent_sales',
    description: 'The most recent completed sales with customer name, number of items and total.',
    permission: 'sale:read',
    input: z.object({ limit: limitInput(20, 5) }),
    async handler({ orgId }, { limit }) {
      const sales = await Sale.find({ orgId, status: 'completed' })
        .sort({ createdAt: -1 })
        .limit(limit)
        .populate('customerId', 'name')
        .select('customerId items total createdAt')
        .lean();
      return {
        sales: sales.map((s) => ({
          date: s.createdAt.toISOString(),
          customer: s.customerId?.name ?? 'Walk-in customer',
          itemCount: s.items.length,
          totalAmount: rs(s.total),
        })),
      };
    },
  },
];