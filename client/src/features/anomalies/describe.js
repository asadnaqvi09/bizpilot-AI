// Alert ki tafseel ka text. Server sirf numbers (metrics) bhejta hai; amount yahan business ki currency mein likhte hain.

import { formatPaisa } from '../../lib/money.js';

// 'YYYY-MM-DD' ko bina timezone khiske dikhata hai (din pehle se business ke timezone ka hai)
export function formatDay(day) {
  const date = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return day;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function describeAlert(alert) {
  const m = alert.metrics ?? {};
  switch (alert.rule) {
    case 'void_spike':
      return `${m.userName ?? 'A user'} voided ${m.count} sales this day. Usually it is about ${m.usualPerDay} a day.`;
    case 'price_jump':
      return `${m.productName}: cost changed from about ${formatPaisa(m.previousAverage)} to ${formatPaisa(m.newCost)} (${m.changePercent > 0 ? '+' : ''}${m.changePercent}%).`;
    case 'sales_drop':
      return `Sales were ${formatPaisa(m.revenue)}, ${m.dropPercent}% below the usual ${formatPaisa(m.usualRevenue)} for this weekday.`;
    default:
      return alert.title;
  }
}

// Alert se related page ka link (jahan dekh kar jaanch ho sake)
export function alertLink(alert) {
  if (alert.rule === 'price_jump' && alert.entity?.id) return `/purchases/${alert.entity.id}`;
  if (alert.rule === 'void_spike') return '/sales';
  if (alert.rule === 'sales_drop') return '/sales';
  return null;
}
