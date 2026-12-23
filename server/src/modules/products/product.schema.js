import { z } from 'zod';
import { makeCrudSchemas } from '../common/crudSchema.js';
import { moneySchema } from '../../utils/money.js';

export const productSchema = makeCrudSchemas({
  categoryId: z.string().regex(/^[a-f\d]{24}$/i).nullable().optional(),
  name: z.string().trim().min(1).max(160),
  sku: z.string().trim().min(1).max(60),
  description: z.string().trim().max(1000).optional(),
  unitPrice: moneySchema,
  costPrice: moneySchema.optional(),
  lowStockThreshold: z.number().int().nonnegative().optional(),
  isActive: z.boolean().optional(),
});
