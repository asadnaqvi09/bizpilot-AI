// Purchases ke tools: kitna kharcha hua aur kis supplier se kitna maal liya.

import { z } from 'zod';
import { Purchase } from '../../modules/purchases/purchase.model.js';
import { Supplier } from '../../modules/suppliers/supplier.model.js';
import { dateInput, dateRange, limitInput, rs, toObjectId } from './utils.tools.js';

export const purchaseTools = [
  {
    name: 'get_purchases_summary',
    description:
      'Received purchases in a date range: number of purchases, total spend, and spend per supplier (top suppliers first).',
    permission: 'purchase:read',
    input: z.object({ ...dateInput, limit: limitInput(20, 10) }),
    async handler({ orgId, settings }, input) {
      const { start, end, from, to } = dateRange(input, settings.timezone);
      const match = {
        orgId: toObjectId(orgId),
        status: 'received',
        createdAt: { $gte: start, $lt: end },
      };
      const [totals, bySupplier] = await Promise.all([
        Purchase.aggregate([
          { $match: match },
          { $group: { _id: null, count: { $sum: 1 }, spend: { $sum: '$total' } } },
        ]),
        Purchase.aggregate([
          { $match: match },
          {
            $group: {
              _id: '$supplierId',
              purchases: { $sum: 1 },
              spend: { $sum: '$total' },
            },
          },
          { $sort: { spend: -1 } },
          { $limit: input.limit },
        ]),
      ]);

      // Supplier ke naam alag se (sirf isi org ke)
      const ids = bySupplier.map((r) => r._id).filter(Boolean);
      const suppliers = await Supplier.find({ _id: { $in: ids }, orgId }).select('name').lean();
      const names = new Map(suppliers.map((s) => [String(s._id), s.name]));

      return {
        from,
        to,
        purchases: totals[0]?.count ?? 0,
        totalSpendAmount: rs(totals[0]?.spend),
        bySupplier: bySupplier.map((r) => ({
          supplier: r._id ? (names.get(String(r._id)) ?? 'Unknown supplier') : 'No supplier',
          purchases: r.purchases,
          spendAmount: rs(r.spend),
        })),
      };
    },
  },

  {
    name: 'get_recent_purchases',
    description: 'The most recent received purchases with supplier, number of items and total.',
    permission: 'purchase:read',
    input: z.object({ limit: limitInput(20, 5) }),
    async handler({ orgId }, { limit }) {
      const purchases = await Purchase.find({ orgId, status: 'received' })
        .sort({ createdAt: -1 })
        .limit(limit)
        .populate('supplierId', 'name')
        .select('supplierId items total createdAt')
        .lean();
      return {
        purchases: purchases.map((p) => ({
          date: p.createdAt.toISOString(),
          supplier: p.supplierId?.name ?? 'No supplier',
          itemCount: p.items.length,
          totalAmount: rs(p.total),
        })),
      };
    },
  },
];