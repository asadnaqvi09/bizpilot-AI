// Product ke zod schemas + list filters (categoryId, isActive, lowStock). Prices paisa mein.

import { z } from 'zod';
import { paisaSchema } from '../../utils/money.js';
import { makeCrudSchemas } from '../common/crudSchema.js';

const objectId = z.string().regex(/^[a-f\d]{24}$/i);
// Query string mein "true"/"false" text aata hai; z.coerce.boolean() 'false' ko bhi true bana deta hai, isliye yeh.
const queryBool = z.enum(['true', 'false']).transform((value) => value === 'true');

export const productSchema = makeCrudSchemas(
  {
    categoryId: objectId.nullable().optional(),
    name: z.string().trim().min(1).max(160),
    sku: z.string().trim().min(1).max(60),
    description: z.string().trim().max(1000).optional(),
    unitPrice: paisaSchema,
    costPrice: paisaSchema.optional(),
    lowStockThreshold: z.number().int().nonnegative().optional(),
    isActive: z.boolean().optional(),
  },
  {
    categoryId: objectId.optional(),
    isActive: queryBool.optional(),
    lowStock: queryBool.optional(),
  },
);
