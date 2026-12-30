// CSV export: har report ko rows mein badalta hai. Amounts bari unit mein, 2 decimal (1250.50), taake Excel mein seedha chalen.

import { dayKey, getOrgSettings } from '../../utils/orgSettings.js';
import { toCsv } from './reports.csv.js';
import * as reports from './reports.service.js';

const money = (minor) => (Number(minor ?? 0) / 100).toFixed(2);
const percent = (value) => (value === null || value === undefined ? '' : value);

const profitHeaders = ['Units sold', 'Revenue', 'Cost of goods', 'Gross profit', 'Margin %', 'Estimated cost %'];
const profitCells = (row) => [
  row.units,
  money(row.revenue),
  money(row.cogs),
  money(row.profit),
  percent(row.marginPercent),
  row.estimatedSharePercent,
];

export async function buildExport(orgId, query) {
  const { report } = query;
  const { timezone } = await getOrgSettings(orgId);

  if (report === 'stock') {
    const { totals, byCategory } = await reports.getStockValuation(orgId);
    const rows = byCategory.map((row) => [row.name, row.products, row.units, money(row.costValue), money(row.retailValue)]);
    rows.push(['TOTAL', totals.products, totals.units, money(totals.costValue), money(totals.retailValue)]);
    return {
      filename: `stock-${dayKey(timezone)}.csv`,
      csv: toCsv(['Category', 'Products', 'Units', 'Stock value (cost)', 'Stock value (retail)'], rows),
    };
  }

  if (report === 'sales-trend') {
    const { range, interval, rows } = await reports.getSalesTrend(orgId, query);
    return {
      filename: `sales-trend-${range.from}-to-${range.to}.csv`,
      csv: toCsv(
        [interval === 'day' ? 'Date' : 'Month', 'Sales', ...profitHeaders],
        rows.map((row) => [row.period, row.sales, ...profitCells(row)]),
      ),
    };
  }

  if (report === 'top-products') {
    const { range, rows } = await reports.getTopProducts(orgId, { ...query, sortBy: 'revenue', limit: 50 });
    return {
      filename: `top-products-${range.from}-to-${range.to}.csv`,
      csv: toCsv(['Product', ...profitHeaders], rows.map((row) => [row.name, ...profitCells(row)])),
    };
  }

  if (report === 'categories') {
    const { range, rows } = await reports.getCategories(orgId, query);
    return {
      filename: `categories-${range.from}-to-${range.to}.csv`,
      csv: toCsv(['Category', ...profitHeaders], rows.map((row) => [row.name, ...profitCells(row)])),
    };
  }

  const { range, rows } = await reports.getCustomers(orgId, query);
  return {
    filename: `customers-${range.from}-to-${range.to}.csv`,
    csv: toCsv(['Customer', 'Sales', ...profitHeaders], rows.map((row) => [row.name, row.sales, ...profitCells(row)])),
  };
}
