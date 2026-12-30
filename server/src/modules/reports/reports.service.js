// Reports ki aggregations. Sab amounts minor unit (paisa/cents) mein wapas jate hain; dikhane ka kaam client/CSV/AI tool karte hain.
// Profit = revenue - COGS. COGS = har sale item ki saved costPrice x quantity (sale ke waqt ka snapshot).
// "Estimated" = wo lines jin ki cost pakki nahi (costEstimated !== false): purani sales ya aisa product jis ki cost 0 thi.
// Sirf completed sales gini jati hain (void nahi). Din/mahine business ke timezone ke hisaab se.

import mongoose from 'mongoose';
import { AppError } from '../../utils/AppError.js';
import { addDays, dayKey, diffDays, getOrgSettings, isRealDate, startOfDay } from '../../utils/orgSettings.js';
import { Category } from '../categories/category.model.js';
import { Customer } from '../customers/customer.model.js';
import { Product } from '../products/product.model.js';
import { Purchase } from '../purchases/purchase.model.js';
import { Sale } from '../sales/sale.model.js';

const oid = (id) => new mongoose.Types.ObjectId(id);
const round1 = (value) => Math.round(value * 10) / 10;

// ---------------------------------------------------------------------------------------------------------------
// Tareekh ki range: { fromDate, toDate } (YYYY-MM-DD, business ka din) -> asli lamhe [start, end)
// ---------------------------------------------------------------------------------------------------------------

export function resolveRange({ fromDate, toDate }, timeZone) {
  const to = toDate ?? dayKey(timeZone);
  const from = fromDate ?? addDays(to, -29);
  if (!isRealDate(from) || !isRealDate(to)) throw new AppError(400, 'Invalid date');
  const days = diffDays(from, to) + 1;
  if (days < 1) throw new AppError(400, 'fromDate must be on or before toDate');
  if (days > 366) throw new AppError(400, 'Date range cannot be longer than one year');
  return { from, to, days, start: startOfDay(from, timeZone), end: startOfDay(addDays(to, 1), timeZone) };
}

// ---------------------------------------------------------------------------------------------------------------
// Aggregation ke tukde
// ---------------------------------------------------------------------------------------------------------------

const saleMatch = (orgId, start, end) => ({
  orgId: oid(orgId),
  status: 'completed',
  createdAt: { $gte: start, $lt: end },
});

// $unwind ke baad har item line ke totals
const lineSums = {
  units: { $sum: '$items.quantity' },
  revenue: { $sum: '$items.lineTotal' },
  cogs: { $sum: { $multiply: [{ $ifNull: ['$items.costPrice', 0] }, '$items.quantity'] } },
  estimatedRevenue: { $sum: { $cond: [{ $ne: ['$items.costEstimated', false] }, '$items.lineTotal', 0] } },
};

// Group ke totals ke saath profit, margin aur "estimated" hissa jorta hai
function withProfit(row = {}) {
  const revenue = row.revenue ?? 0;
  const cogs = row.cogs ?? 0;
  const profit = revenue - cogs;
  return {
    units: row.units ?? 0,
    revenue,
    cogs,
    profit,
    marginPercent: revenue > 0 ? round1((profit / revenue) * 100) : null,
    estimatedSharePercent: revenue > 0 ? round1(((row.estimatedRevenue ?? 0) / revenue) * 100) : 0,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Building blocks (AI tools bhi inhi ko istemal karte hain: start/end Date lete hain)
// ---------------------------------------------------------------------------------------------------------------

export async function computeTotals(orgId, start, end) {
  const [lines, salesCount] = await Promise.all([
    Sale.aggregate([
      { $match: saleMatch(orgId, start, end) },
      { $unwind: '$items' },
      { $group: { _id: null, ...lineSums } },
    ]),
    Sale.countDocuments(saleMatch(orgId, start, end)),
  ]);
  const totals = withProfit(lines[0]);
  return {
    salesCount,
    unitsSold: totals.units,
    revenue: totals.revenue,
    cogs: totals.cogs,
    grossProfit: totals.profit,
    marginPercent: totals.marginPercent,
    estimatedSharePercent: totals.estimatedSharePercent,
    averageSale: salesCount ? Math.round(totals.revenue / salesCount) : 0,
  };
}

export async function computeTopProducts(orgId, start, end, sortBy = 'revenue', limit = 10) {
  const field = sortBy === 'quantity' ? 'units' : sortBy; // 'revenue' | 'profit' | 'units'
  const rows = await Sale.aggregate([
    { $match: saleMatch(orgId, start, end) },
    { $unwind: '$items' },
    { $group: { _id: '$items.productId', name: { $last: '$items.name' }, ...lineSums } },
    { $addFields: { profit: { $subtract: ['$revenue', '$cogs'] } } },
    { $sort: { [field]: -1, _id: 1 } },
    { $limit: limit },
  ]);
  return rows.map((row) => ({ productId: row._id, name: row.name, ...withProfit(row) }));
}

// ---------------------------------------------------------------------------------------------------------------
// Endpoints ka logic
// ---------------------------------------------------------------------------------------------------------------

const percentChange = (current, previous) =>
  previous ? round1(((current - previous) / Math.abs(previous)) * 100) : null;

// KPI cards: is range ke totals, pichli barabar range ke totals, aur farq (%)
export async function getOverview(orgId, query) {
  const { timezone } = await getOrgSettings(orgId);
  const range = resolveRange(query, timezone);
  const prevTo = addDays(range.from, -1);
  const prevFrom = addDays(prevTo, -(range.days - 1));
  const prevStart = startOfDay(prevFrom, timezone);

  const [current, previous, purchases] = await Promise.all([
    computeTotals(orgId, range.start, range.end),
    computeTotals(orgId, prevStart, range.start),
    Purchase.aggregate([
      { $match: { orgId: oid(orgId), status: 'received', createdAt: { $gte: range.start, $lt: range.end } } },
      { $group: { _id: null, spend: { $sum: '$total' }, count: { $sum: 1 } } },
    ]),
  ]);

  return {
    range: { from: range.from, to: range.to, days: range.days },
    previousRange: { from: prevFrom, to: prevTo },
    current: { ...current, purchaseSpend: purchases[0]?.spend ?? 0, purchaseCount: purchases[0]?.count ?? 0 },
    previous,
    changePercent: {
      revenue: percentChange(current.revenue, previous.revenue),
      grossProfit: percentChange(current.grossProfit, previous.grossProfit),
      salesCount: percentChange(current.salesCount, previous.salesCount),
    },
  };
}

// Din ba din (ya lambi range mein mahine ba mahine) revenue / cost / profit. Khali dinon par zero bharte hain.
export async function getSalesTrend(orgId, query) {
  const { timezone } = await getOrgSettings(orgId);
  const range = resolveRange(query, timezone);
  const interval = range.days <= 31 ? 'day' : 'month';
  const format = interval === 'day' ? '%Y-%m-%d' : '%Y-%m';

  const rows = await Sale.aggregate([
    { $match: saleMatch(orgId, range.start, range.end) },
    { $unwind: '$items' },
    {
      $group: {
        _id: { $dateToString: { format, date: '$createdAt', timezone } },
        sales: { $addToSet: '$_id' },
        ...lineSums,
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const byPeriod = new Map(rows.map((row) => [row._id, { period: row._id, sales: row.sales.length, ...withProfit(row) }]));
  const shownRange = { from: range.from, to: range.to, days: range.days };
  if (interval === 'month') return { range: shownRange, interval, rows: [...byPeriod.values()] };

  const filled = [];
  for (let day = range.from; day <= range.to; day = addDays(day, 1)) {
    filled.push(byPeriod.get(day) ?? { period: day, sales: 0, ...withProfit() });
  }
  return { range: shownRange, interval, rows: filled };
}

export async function getTopProducts(orgId, query) {
  const { timezone } = await getOrgSettings(orgId);
  const range = resolveRange(query, timezone);
  const rows = await computeTopProducts(orgId, range.start, range.end, query.sortBy, query.limit);
  return { range: { from: range.from, to: range.to, days: range.days }, sortBy: query.sortBy, rows };
}

// Category ke hisaab se: item -> product -> category. Category hata di gayi ho ya na ho to "Uncategorized".
export async function getCategories(orgId, query) {
  const { timezone } = await getOrgSettings(orgId);
  const range = resolveRange(query, timezone);
  const rows = await Sale.aggregate([
    { $match: saleMatch(orgId, range.start, range.end) },
    { $unwind: '$items' },
    { $group: { _id: '$items.productId', ...lineSums } },
    {
      $lookup: {
        from: Product.collection.name,
        localField: '_id',
        foreignField: '_id',
        pipeline: [{ $project: { categoryId: 1 } }],
        as: 'product',
      },
    },
    { $set: { categoryId: { $ifNull: [{ $first: '$product.categoryId' }, null] } } },
    {
      $group: {
        _id: '$categoryId',
        units: { $sum: '$units' },
        revenue: { $sum: '$revenue' },
        cogs: { $sum: '$cogs' },
        estimatedRevenue: { $sum: '$estimatedRevenue' },
      },
    },
    {
      $lookup: {
        from: Category.collection.name,
        localField: '_id',
        foreignField: '_id',
        pipeline: [{ $project: { name: 1 } }],
        as: 'category',
      },
    },
    { $set: { name: { $ifNull: [{ $first: '$category.name' }, 'Uncategorized'] } } },
    { $sort: { revenue: -1 } },
  ]);
  return {
    range: { from: range.from, to: range.to, days: range.days },
    rows: rows.map((row) => ({ categoryId: row._id, name: row.name, ...withProfit(row) })),
  };
}

// Customer ke hisaab se top 20 (customer ke baghair sales "Walk-in customers" mein)
export async function getCustomers(orgId, query) {
  const { timezone } = await getOrgSettings(orgId);
  const range = resolveRange(query, timezone);
  const rows = await Sale.aggregate([
    { $match: saleMatch(orgId, range.start, range.end) },
    { $unwind: '$items' },
    { $group: { _id: '$customerId', sales: { $addToSet: '$_id' }, ...lineSums } },
    { $sort: { revenue: -1 } },
    { $limit: 20 },
    {
      $lookup: {
        from: Customer.collection.name,
        localField: '_id',
        foreignField: '_id',
        pipeline: [{ $project: { name: 1 } }],
        as: 'customer',
      },
    },
    { $set: { name: { $ifNull: [{ $first: '$customer.name' }, 'Walk-in customers'] } } },
  ]);
  return {
    range: { from: range.from, to: range.to, days: range.days },
    rows: rows.map((row) => ({ customerId: row._id, name: row.name, sales: row.sales.length, ...withProfit(row) })),
  };
}

// Maujooda stock ki qeemat: cost par aur bechne ki qeemat par (range ki zaroorat nahi)
export async function getStockValuation(orgId) {
  const match = { orgId: oid(orgId), isActive: true };
  const sums = {
    products: { $sum: 1 },
    units: { $sum: '$stock' },
    costValue: { $sum: { $multiply: ['$stock', { $ifNull: ['$costPrice', 0] }] } },
    retailValue: { $sum: { $multiply: ['$stock', '$unitPrice'] } },
    withoutCost: { $sum: { $cond: [{ $and: [{ $gt: ['$stock', 0] }, { $lte: [{ $ifNull: ['$costPrice', 0] }, 0] }] }, 1, 0] } },
  };
  const [totals, byCategory] = await Promise.all([
    Product.aggregate([{ $match: match }, { $group: { _id: null, ...sums } }]),
    Product.aggregate([
      { $match: match },
      { $group: { _id: '$categoryId', ...sums } },
      {
        $lookup: {
          from: Category.collection.name,
          localField: '_id',
          foreignField: '_id',
          pipeline: [{ $project: { name: 1 } }],
          as: 'category',
        },
      },
      { $set: { name: { $ifNull: [{ $first: '$category.name' }, 'Uncategorized'] } } },
      { $sort: { costValue: -1 } },
    ]),
  ]);
  const total = totals[0] ?? {};
  return {
    totals: {
      products: total.products ?? 0,
      units: total.units ?? 0,
      costValue: total.costValue ?? 0,
      retailValue: total.retailValue ?? 0,
      potentialProfit: (total.retailValue ?? 0) - (total.costValue ?? 0),
      productsWithoutCost: total.withoutCost ?? 0,
    },
    byCategory: byCategory.map((row) => ({
      categoryId: row._id,
      name: row.name,
      products: row.products,
      units: row.units,
      costValue: row.costValue,
      retailValue: row.retailValue,
    })),
  };
}
