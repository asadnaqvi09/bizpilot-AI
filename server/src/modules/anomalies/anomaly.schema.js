// Alerts ke query/body checks.

import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i);

export const anomalySchema = {
  list: z.object({
    query: z
      .object({
        page: z.coerce.number().int().positive().optional(),
        limit: z.coerce.number().int().min(1).max(100).optional(),
        status: z.enum(['open', 'acknowledged', 'dismissed', 'all']).optional(),
      })
      .default({}),
  }),
  update: z.object({
    params: z.object({ id: objectId }),
    body: z.strictObject({ status: z.enum(['open', 'acknowledged', 'dismissed']) }),
  }),
};
