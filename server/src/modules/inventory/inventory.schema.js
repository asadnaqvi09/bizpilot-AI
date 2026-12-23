// Inventory ke zod schemas (adjustment strict, referenceId client se nahi aata).

import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i);

export const adjustStockSchema = z.object({
  body: z.strictObject({
    productId: objectId,
    quantityChange: z
      .number()
      .int()
      .min(-1_000_000)
      .max(1_000_000)
      .refine((value) => value !== 0, 'Quantity change cannot be zero'),
    reason: z.string().trim().min(1).max(200),
  }),
});

export const movementListSchema = z.object({
  query: z
    .object({
      page: z.coerce.number().int().positive().optional(),
      limit: z.coerce.number().int().min(1).max(100).optional(),
      productId: objectId.optional(),
    })
    .default({}),
});
