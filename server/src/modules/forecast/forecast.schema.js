// GET /forecast ki query ka zod schema.

import { z } from 'zod';

export const forecastSchema = {
  query: z.object({
    query: z
      .object({
        leadTimeDays: z.coerce.number().int().min(0).max(90).default(7), // supplier se maal aane mein kitne din
        safetyDays: z.coerce.number().int().min(0).max(30).default(3), // bachao ke extra din
        coverDays: z.coerce.number().int().min(1).max(180).default(30), // maal aane ke baad kitne din ka stock chahiye
        status: z.enum(['out_of_stock', 'reorder_now', 'reorder_soon', 'ok', 'overstock']).optional(),
        search: z.string().trim().max(100).optional(),
        limit: z.coerce.number().int().min(1).max(500).default(200),
      })
      .default({}),
  }),
};
