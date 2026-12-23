// Sale ke zod schemas. Client sirf productId + quantity bhejta hai, price server DB se leta hai.

import { z } from 'zod';
import { makeCrudSchemas } from '../common/crudSchema.js';

const objectId = z.string().regex(/^[a-f\d]{24}$/i);
const base = makeCrudSchemas({
  customerId: objectId.optional(),
  items: z
    .array(z.strictObject({ productId: objectId, quantity: z.number().int().positive().max(100_000) }))
    .min(1)
    .max(100),
  notes: z.string().trim().max(1000).optional(),
});
export const saleSchema = {
  ...base,
  update: z.object({
    params: z.object({ id: objectId }),
    body: z
      .strictObject({
        status: z.enum(['completed', 'void']).optional(),
        notes: z.string().trim().max(1000).optional(),
      })
      .refine((value) => Object.keys(value).length > 0, 'At least one field is required'),
  }),
};
