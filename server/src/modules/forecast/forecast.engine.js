// Forecast ka hisaab (database nahi chhoota, sirf numbers): pichli sales se roz ki ausat bikri nikalta hai, phir batata hai
// stock kitne din chalega aur kitna mangwana chahiye. Ye andaza hai (guess), yaqeen nahi: kam data wale products ko "low" confidence milta hai.
//
// Tareeqa (seedha aur samajhne mein aasan):
//   rate (units/din) = aadha pichle 14 din ki ausat + aadha pichle 28 din ki ausat  (naya rujhan zyada wazan, magar achanak
//                      ek din ki bikri se faisla nahi). Naye product ke liye jitne din purane hain utne hi din ginte hain (kam az kam 7).
//   daysOfStock      = stock / rate
//   reorder point    = rate x (leadTimeDays + safetyDays)
//   suggested qty    = rate x (leadTimeDays + safetyDays + coverDays) - stock

import { addDays, diffDays } from '../../utils/orgSettings.js';

const round1 = (value) => Math.round(value * 10) / 10;
export const HORIZON_DAYS = 30;
const STATUS_ORDER = { out_of_stock: 0, reorder_now: 1, reorder_soon: 2, ok: 3, overstock: 4 };

/**
 * products: [{ productId, name, sku, stock, costPrice, createdDay }]
 * sold:     Map(productId -> Map('YYYY-MM-DD' -> units))   (sirf mukammal din, aaj shamil nahi)
 * today:    'YYYY-MM-DD' (business ke timezone ka aaj)
 * options:  { leadTimeDays, safetyDays, coverDays }
 */
export function computeForecast(products, sold, today, { leadTimeDays, safetyDays, coverDays }) {
  const rows = [];

  for (const product of products) {
    const days = sold.get(product.productId);
    if (!days || days.size === 0) continue; // jis ki bikri hi nahi, us ka andaza bhi nahi

    const age = Math.max(0, diffDays(product.createdDay, today));
    const span28 = Math.min(28, Math.max(7, age));
    const span14 = Math.min(14, span28);

    let units28 = 0;
    let units14 = 0;
    let sellingDays = 0;
    for (let back = 1; back <= span28; back += 1) {
      const qty = days.get(addDays(today, -back)) ?? 0;
      if (qty > 0) sellingDays += 1;
      units28 += qty;
      if (back <= span14) units14 += qty;
    }
    if (units28 === 0) continue;

    const rate28 = units28 / span28;
    const rate14 = units14 / span14;
    const rate = span28 < 14 ? rate28 : 0.5 * rate14 + 0.5 * rate28;

    let trendPercent = null;
    if (span28 >= 28) {
      const previous14 = units28 - units14;
      if (previous14 > 0) trendPercent = round1(((units14 - previous14) / previous14) * 100);
    }

    const confidence = span28 < 14 || sellingDays < 4 ? 'low' : sellingDays >= 12 ? 'high' : 'medium';
    const stock = product.stock;
    const daysOfStock = rate > 0 ? stock / rate : null;

    let status = 'ok';
    if (stock <= 0) status = 'out_of_stock';
    else if (daysOfStock <= leadTimeDays) status = 'reorder_now';
    else if (daysOfStock <= leadTimeDays + safetyDays) status = 'reorder_soon';
    else if (daysOfStock > 120) status = 'overstock';

    const target = rate * (leadTimeDays + safetyDays + coverDays);
    const suggestedQty = status === 'ok' || status === 'overstock' ? 0 : Math.max(1, Math.ceil(target - stock));

    rows.push({
      productId: product.productId,
      name: product.name,
      sku: product.sku,
      stock,
      dailyRate: rate >= 1 ? round1(rate) : Math.round(rate * 100) / 100,
      forecastUnits: Math.ceil(rate * HORIZON_DAYS),
      trendPercent,
      daysOfStock: daysOfStock === null ? null : round1(daysOfStock),
      stockoutDay: daysOfStock === null || stock <= 0 ? null : addDays(today, Math.floor(daysOfStock)),
      status,
      confidence,
      suggestedQty,
      estimatedCost: suggestedQty * (product.costPrice ?? 0),
    });
  }

  // Sab se zaroori pehle, phir jis ka stock sab se kam din chalega
  rows.sort(
    (a, b) =>
      STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
      (a.daysOfStock ?? Infinity) - (b.daysOfStock ?? Infinity) ||
      a.name.localeCompare(b.name),
  );
  return rows;
}

export function summarizeForecast(rows) {
  const count = (status) => rows.filter((row) => row.status === status).length;
  return {
    products: rows.length,
    outOfStock: count('out_of_stock'),
    reorderNow: count('reorder_now'),
    reorderSoon: count('reorder_soon'),
    overstock: count('overstock'),
    suggestedOrderCost: rows.reduce((sum, row) => sum + row.estimatedCost, 0),
  };
}
