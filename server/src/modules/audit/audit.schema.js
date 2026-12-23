// GET /audit ki query ka zod schema.
import { z } from 'zod';

export const auditSchema = {
  list: z.object({
    query: z
      .object({
        page: z.coerce.number().int().positive().optional(),
        limit: z.coerce.number().int().min(1).max(100).optional(),
      })
      .default({}),
  }),
};
