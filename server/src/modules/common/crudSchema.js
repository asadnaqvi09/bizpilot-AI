import { z } from 'zod';

export function makeCrudSchemas(fields) {
  const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
  const base = z.object(fields);
  const createBody = base;
  const updateBody = base.partial().refine((value) => Object.keys(value).length > 0, 'At least one field is required');
  return {
    list: z.object({ query: z.object({
      page: z.coerce.number().int().positive().optional(),
      limit: z.coerce.number().int().min(1).max(100).optional(),
    }).default({}) }),
    create: z.object({ body: createBody }),
    byId: z.object({ params: z.object({ id: objectId }) }),
    update: z.object({ params: z.object({ id: objectId }), body: updateBody }),
  };
}
