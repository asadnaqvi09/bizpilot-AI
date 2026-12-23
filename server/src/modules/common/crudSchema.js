// Generic zod schemas (list/create/byId/update) kisi bhi module ki fields se banate hain. Create/update strict hain.

import { z } from 'zod';

export function makeCrudSchemas(fields, listQuery = {}) {
  const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
  const base = z.strictObject(fields);
  const createBody = base;
  const updateBody = base.partial().refine((value) => Object.keys(value).length > 0, 'At least one field is required');
  return {
    list: z.object({
      query: z
        .object({
          page: z.coerce.number().int().positive().optional(),
          limit: z.coerce.number().int().min(1).max(100).optional(),
          search: z.string().trim().min(1).max(100).optional(),
          ...listQuery,
        })
        .default({}),
    }),
    create: z.object({ body: createBody }),
    byId: z.object({ params: z.object({ id: objectId }) }),
    update: z.object({ params: z.object({ id: objectId }), body: updateBody }),
  };
}
