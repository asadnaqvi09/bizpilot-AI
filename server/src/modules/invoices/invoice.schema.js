// Invoice scan ke zod schemas. Convert ka body purchase wale rules jaisa hai (quantity poora number, unitCost minor unit).

import { z } from 'zod';
import { moneySchema } from '../../utils/money.js';

const objectId = z.string().regex(/^[a-f\d]{24}$/i);

export const invoiceSchema = {
  list: z.object({
    query: z
      .object({
        page: z.coerce.number().int().positive().optional(),
        limit: z.coerce.number().int().min(1).max(100).optional(),
      })
      .default({}),
  }),
  id: z.object({ params: z.object({ id: objectId }) }),
  convert: z.object({
    params: z.object({ id: objectId }),
    body: z.strictObject({
      supplierId: objectId.optional(),
      notes: z.string().trim().max(500).optional(),
      items: z
        .array(
          z.strictObject({
            productId: objectId,
            quantity: z.number().int().positive().max(100_000),
            unitCost: moneySchema,
          }),
        )
        .min(1)
        .max(100),
    }),
  }),
};
