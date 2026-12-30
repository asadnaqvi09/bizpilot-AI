// Customers ke tools. Phone/email/address AI ko nahi bheje jate, sirf naam aur khareedari ke numbers.

import { z } from 'zod';
import { Customer } from '../../modules/customers/customer.model.js';
import { Sale } from '../../modules/sales/sale.model.js';
import { ToolError, dateInput, dateRange, escapeRegex, limitInput, rs, toObjectId } from './utils.tools.js';

export const customerTools = [
  {
    name: 'search_customers',
    description:
      'Find customers by part of their name. Returns the customer id (needed for get_customer_summary) and name.',
    permission: 'customer:read',
    input: z.object({
      query: z.string().trim().min(1).max(80).describe('Part of the customer name'),
      limit: limitInput(10, 5),
    }),
    async handler({ orgId }, { query, limit }) {
      const customers = await Customer.find({ orgId, name: new RegExp(escapeRegex(query), 'i') })
        .sort({ name: 1 })
        .limit(limit)
        .select('name')
        .lean();
      return { customers: customers.map((c) => ({ id: String(c._id), name: c.name })) };
    },
  },

  {
    name: 'get_top_customers',
    description:
      'Customers who bought the most in a date range, ranked by total spent. Sales without a customer are ignored.',
    permission: 'customer:read',
    input: z.object({ ...dateInput, limit: limitInput() }),
    async handler({ orgId, settings }, input) {
      const { start, end, from, to } = dateRange(input, settings.timezone);
      const rows = await Sale.aggregate([
        {
          $match: {
            orgId: toObjectId(orgId),
            status: 'completed',
            customerId: { $ne: null },
            createdAt: { $gte: start, $lt: end },
          },
        },
        {
          $group: {
            _id: '$customerId',
            purchases: { $sum: 1 },
            spent: { $sum: '$total' },
            lastPurchase: { $max: '$createdAt' },
          },
        },
        { $sort: { spent: -1 } },
        { $limit: input.limit },
      ]);

      const customers = await Customer.find({ _id: { $in: rows.map((r) => r._id) }, orgId })
        .select('name')
        .lean();
      const names = new Map(customers.map((c) => [String(c._id), c.name]));

      return {
        from,
        to,
        customers: rows.map((r) => ({
          name: names.get(String(r._id)) ?? 'Unknown customer',
          purchases: r.purchases,
          totalSpentAmount: rs(r.spent),
          lastPurchase: r.lastPurchase.toISOString(),
        })),
      };
    },
  },

  {
    name: 'get_customer_summary',
    description:
      'One customer: total purchases, total spent, last purchase date and their most bought products. Get the id from search_customers first.',
    permission: 'customer:read',
    input: z.object({
      customerId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, 'customerId must come from search_customers')
        .describe('Customer id from search_customers'),
    }),
    async handler({ orgId }, { customerId }) {
      // Tenant check: customer isi org ka hona chahiye
      const customer = await Customer.findOne({ _id: customerId, orgId }).select('name').lean();
      if (!customer) throw new ToolError('Customer not found');

      const match = {
        orgId: toObjectId(orgId),
        customerId: toObjectId(customerId),
        status: 'completed',
      };
      const [totals, topProducts] = await Promise.all([
        Sale.aggregate([
          { $match: match },
          {
            $group: {
              _id: null,
              purchases: { $sum: 1 },
              spent: { $sum: '$total' },
              first: { $min: '$createdAt' },
              last: { $max: '$createdAt' },
            },
          },
        ]),
        Sale.aggregate([
          { $match: match },
          { $unwind: '$items' },
          {
            $group: {
              _id: '$items.productId',
              name: { $last: '$items.name' },
              quantity: { $sum: '$items.quantity' },
            },
          },
          { $sort: { quantity: -1 } },
          { $limit: 5 },
        ]),
      ]);

      const t = totals[0];
      return {
        name: customer.name,
        purchases: t?.purchases ?? 0,
        totalSpentAmount: rs(t?.spent),
        averagePurchaseAmount: t?.purchases ? rs(t.spent / t.purchases) : 0,
        firstPurchase: t?.first?.toISOString() ?? null,
        lastPurchase: t?.last?.toISOString() ?? null,
        mostBoughtProducts: topProducts.map((p) => ({ name: p.name, quantity: p.quantity })),
      };
    },
  },
];