import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i);
export const adjustStockSchema = z.object({ body: z.object({
  productId: objectId,
  quantityChange: z.number().int().refine((value) => value !== 0, 'Quantity change cannot be zero'),
  reason: z.string().trim().min(1).max(200),
  referenceId: objectId.optional(),
}) });
export const movementListSchema = z.object({ query: z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  productId: objectId.optional(),
}).default({}) });
