// Teen rules. Ye sirf hisaab karte hain (database nahi chhoote): service data tayyar karke deti hai, yahan se alerts ki list wapas.
// Har rule ka "normal" us business ke apne purane data se nikalta hai, koi fixed rakam nahi (sirf kam az kam hadd hain taake chhoti
// baton par alert na aaye). Din 'YYYY-MM-DD' strings hain (business ke timezone ke).

import { addDays } from '../../utils/orgSettings.js';

const round1 = (value) => Math.round(value * 10) / 10;
const round2 = (value) => Math.round(value * 100) / 100;

// -----------------------------------------------------------------------------------------------------------------
// 1. Void spike: ek user ne ek din mein apni aam aadat se bohat zyada sales void ki.
//    Alert tab jab us din ki voids >= 3 ho, aur pichle 28 din ke roz ke average ki 3 guna (+1) se kam na ho.
//    rows = [{ userId, day, count }]  (voids, pichle 28 din + evalDays)
// -----------------------------------------------------------------------------------------------------------------
export function detectVoidSpikes(rows, evalDays) {
  const perUser = new Map();
  for (const { userId, day, count } of rows) {
    if (!perUser.has(userId)) perUser.set(userId, new Map());
    perUser.get(userId).set(day, count);
  }

  const alerts = [];
  for (const [userId, days] of perUser) {
    for (const day of evalDays) {
      const count = days.get(day) ?? 0;
      if (count < 3) continue;
      let baselineTotal = 0;
      for (let back = 1; back <= 28; back += 1) baselineTotal += days.get(addDays(day, -back)) ?? 0;
      const usualPerDay = baselineTotal / 28;
      const threshold = Math.max(3, Math.ceil(usualPerDay * 3) + 1);
      if (count < threshold) continue;
      alerts.push({
        rule: 'void_spike',
        severity: count >= threshold * 2 ? 'critical' : 'warning',
        title: 'Unusual number of voided sales',
        day,
        entity: { kind: 'User', id: userId },
        metrics: { count, usualPerDay: round2(usualPerDay) },
        dedupeKey: `void_spike:${userId}:${day}`,
      });
    }
  }
  return alerts;
}

// -----------------------------------------------------------------------------------------------------------------
// 2. Price jump: kisi product ki nayi purchase ki cost, pichle 90 din ki apni purchases ke average se 25% ya zyada alag
//    (aur kam az kam 1.00 ka farq). Upar bhi aur neeche bhi: dono ghalat entry ya supplier ke rate badalne ka ishara hain.
//    rows = [{ purchaseId, productId, name, unitCost, day, at }]   (at = Date; received purchases, purane se naye)
//    sinceDay: sirf is din ya baad ki purchases par alert
// -----------------------------------------------------------------------------------------------------------------
export function detectPriceJumps(rows, sinceDay) {
  const byProduct = new Map();
  for (const row of rows) {
    if (!byProduct.has(row.productId)) byProduct.set(row.productId, []);
    byProduct.get(row.productId).push(row);
  }

  const alerts = [];
  const NINETY_DAYS = 90 * 24 * 60 * 60 * 1000;
  for (const [productId, list] of byProduct) {
    list.sort((a, b) => a.at - b.at);
    list.forEach((row, index) => {
      if (row.day < sinceDay) return;
      const earlier = list.slice(0, index).filter((prev) => row.at - prev.at <= NINETY_DAYS && prev.unitCost > 0);
      if (earlier.length === 0) return;
      const average = earlier.reduce((sum, prev) => sum + prev.unitCost, 0) / earlier.length;
      const change = (row.unitCost - average) / average;
      if (Math.abs(change) < 0.25 || Math.abs(row.unitCost - average) < 100) return;
      alerts.push({
        rule: 'price_jump',
        severity: Math.abs(change) >= 0.5 ? 'critical' : 'warning',
        title: change > 0 ? 'Cost price went up sharply' : 'Cost price dropped sharply',
        day: row.day,
        entity: { kind: 'Purchase', id: row.purchaseId },
        metrics: {
          productId,
          productName: row.name,
          previousAverage: Math.round(average),
          newCost: row.unitCost,
          changePercent: round1(change * 100),
        },
        dedupeKey: `price_jump:${row.purchaseId}:${productId}`,
      });
    });
  }
  return alerts;
}

// -----------------------------------------------------------------------------------------------------------------
// 3. Sales drop: ek mukammal din ki revenue, pichle 4 haftoN ke USI HAFTE KE DIN (jaise 4 Mangal) ke average se aadhi se kam.
//    Jis din dukaan aam tor par band ho (4 mein se 3 haftoN se kam mein sales) us par alert nahi (jaise Jumma ki chutti).
//    revenueByDay = Map('YYYY-MM-DD' -> revenue minor unit). evalDays mein aaj shamil nahi (aaj abhi poora nahi hua).
// -----------------------------------------------------------------------------------------------------------------
export function detectSalesDrops(revenueByDay, evalDays) {
  const alerts = [];
  for (const day of evalDays) {
    const past = [7, 14, 21, 28].map((back) => revenueByDay.get(addDays(day, -back)) ?? 0).filter((value) => value > 0);
    if (past.length < 3) continue;
    const usual = past.reduce((sum, value) => sum + value, 0) / past.length;
    const revenue = revenueByDay.get(day) ?? 0;
    if (revenue >= usual * 0.5) continue;
    alerts.push({
      rule: 'sales_drop',
      severity: revenue < usual * 0.25 ? 'critical' : 'warning',
      title: 'Sales were much lower than usual',
      day,
      entity: {},
      metrics: { revenue, usualRevenue: Math.round(usual), dropPercent: round1((1 - revenue / usual) * 100) },
      dedupeKey: `sales_drop:${day}`,
    });
  }
  return alerts;
}
