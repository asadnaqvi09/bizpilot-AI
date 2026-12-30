// Reports ke query checks. Tareekhein business ke apne timezone ki hoti hain (YYYY-MM-DD). Na den to pichle 30 din.

import { z } from 'zod';

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');
const range = { fromDate: dateString.optional(), toDate: dateString.optional() };

export const reportSchema = {
  range: z.object({ query: z.object(range) }),
  topProducts: z.object({
    query: z.object({
      ...range,
      sortBy: z.enum(['revenue', 'profit', 'quantity']).default('revenue'),
      limit: z.coerce.number().int().min(1).max(50).default(10),
    }),
  }),
  export: z.object({
    query: z.object({
      ...range,
      report: z.enum(['sales-trend', 'top-products', 'categories', 'customers', 'stock']),
    }),
  }),
};
