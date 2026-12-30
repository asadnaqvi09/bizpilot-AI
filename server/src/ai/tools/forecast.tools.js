// Forecast ke tools: "kaunsa maal khatam hone wala hai", "is product ki agle 30 din ki demand". Sirf 'forecast:read' wale role ko nazar aate hain.
// Ye andaza hai (pichli sales se), AI ko jawab mein ye baat batani chahiye.

import { z } from 'zod';
import { getForecast } from '../../modules/forecast/forecast.service.js';
import { limitInput, rs } from './utils.tools.js';

const NOTE = 'This is an estimate based on recent sales, not a guarantee.';
const leadTimeDays = z.coerce.number().int().min(0).max(90).default(7).describe('Days the supplier takes to deliver');

const shape = (row) => ({
  product: row.name,
  sku: row.sku,
  stock: row.stock,
  averagePerDay: row.dailyRate,
  next30DaysUnits: row.forecastUnits,
  daysOfStockLeft: row.daysOfStock,
  stockRunsOutOn: row.stockoutDay,
  trendPercent: row.trendPercent,
  status: row.status,
  confidence: row.confidence,
});

export const forecastTools = [
  {
    name: 'get_reorder_suggestions',
    description:
      'Products that are out of stock or will run out before a new order can arrive, with a suggested order quantity and estimated cost. Based on recent sales speed.',
    permission: 'forecast:read',
    input: z.object({ leadTimeDays, limit: limitInput(30, 10) }),
    async handler({ orgId }, { leadTimeDays: lead, limit }) {
      const data = await getForecast(orgId, { leadTimeDays: lead, safetyDays: 3, coverDays: 30, limit: 500 });
      const urgent = data.rows.filter((row) => ['out_of_stock', 'reorder_now', 'reorder_soon'].includes(row.status));
      return {
        note: NOTE,
        productsNeedingReorder: urgent.length,
        suggestions: urgent.slice(0, limit).map((row) => ({
          ...shape(row),
          suggestedOrderQuantity: row.suggestedQty,
          estimatedOrderCostAmount: rs(row.estimatedCost),
        })),
      };
    },
  },
  {
    name: 'get_demand_forecast',
    description:
      'Expected sales (units) for the next 30 days and how long current stock will last. Search one product by name or SKU, or leave empty for the products with the lowest stock cover.',
    permission: 'forecast:read',
    input: z.object({
      productName: z.string().trim().max(100).optional().describe('Product name or SKU (partial match)'),
      limit: limitInput(30, 10),
    }),
    async handler({ orgId }, { productName, limit }) {
      const data = await getForecast(orgId, {
        leadTimeDays: 7,
        safetyDays: 3,
        coverDays: 30,
        search: productName,
        limit,
      });
      return { note: NOTE, matchingProducts: data.total, forecasts: data.rows.map(shape) };
    },
  },
];
