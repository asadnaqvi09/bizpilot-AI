// Forecast ka data tayyar karta hai: pichle 28 mukammal din ki completed sales (product x din) aur active products ka maujooda stock,
// phir forecast.engine ko deta hai. Sirf padhta hai, kuch badalta nahi.

import mongoose from 'mongoose';
import { addDays, dayKey, getOrgSettings, startOfDay } from '../../utils/orgSettings.js';
import { Product } from '../products/product.model.js';
import { Sale } from '../sales/sale.model.js';
import { computeForecast, HORIZON_DAYS, summarizeForecast } from './forecast.engine.js';

export async function getForecast(orgId, options) {
  const { timezone } = await getOrgSettings(orgId);
  const today = dayKey(timezone);
  const oid = new mongoose.Types.ObjectId(orgId);

  const [sales, products] = await Promise.all([
    Sale.aggregate([
      {
        $match: {
          orgId: oid,
          status: 'completed',
          createdAt: { $gte: startOfDay(addDays(today, -28), timezone), $lt: startOfDay(today, timezone) },
        },
      },
      { $unwind: '$items' },
      {
        $group: {
          _id: {
            productId: '$items.productId',
            day: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone } },
          },
          units: { $sum: '$items.quantity' },
        },
      },
    ]),
    Product.find({ orgId: oid, isActive: true }).select('name sku stock costPrice createdAt').lean(),
  ]);

  const sold = new Map();
  for (const row of sales) {
    const key = String(row._id.productId);
    if (!sold.has(key)) sold.set(key, new Map());
    sold.get(key).set(row._id.day, row.units);
  }

  const rows = computeForecast(
    products.map((product) => ({
      productId: String(product._id),
      name: product.name,
      sku: product.sku,
      stock: product.stock ?? 0,
      costPrice: product.costPrice ?? 0,
      createdDay: dayKey(timezone, product.createdAt),
    })),
    sold,
    today,
    options,
  );

  const search = options.search?.trim().toLowerCase();
  const shown = rows.filter(
    (row) =>
      (!options.status || row.status === options.status) &&
      (!search || row.name.toLowerCase().includes(search) || String(row.sku).toLowerCase().includes(search)),
  );

  return {
    today,
    horizonDays: HORIZON_DAYS,
    params: { leadTimeDays: options.leadTimeDays, safetyDays: options.safetyDays, coverDays: options.coverDays },
    summary: summarizeForecast(rows),
    total: shown.length,
    rows: shown.slice(0, options.limit),
  };
}
