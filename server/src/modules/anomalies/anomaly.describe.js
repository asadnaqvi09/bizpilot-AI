// Alert ko seedhe lafzon mein likhta hai (AI tool ke liye). Amounts bari unit mein, currency ka naam AI ko runTool khud deta hai.

const amount = (minor) => Math.round(Number(minor ?? 0)) / 100;

export function describeAnomaly(anomaly) {
  const m = anomaly.metrics ?? {};
  switch (anomaly.rule) {
    case 'void_spike':
      return `${m.userName ?? 'A user'} voided ${m.count} sales on ${anomaly.day}; usually about ${m.usualPerDay} per day.`;
    case 'price_jump':
      return `${m.productName}: cost changed from about ${amount(m.previousAverage)} to ${amount(m.newCost)} (${m.changePercent > 0 ? '+' : ''}${m.changePercent}%) on ${anomaly.day}.`;
    case 'sales_drop':
      return `Sales on ${anomaly.day} were ${amount(m.revenue)}, ${m.dropPercent}% below the usual ${amount(m.usualRevenue)} for that weekday.`;
    default:
      return anomaly.title;
  }
}
