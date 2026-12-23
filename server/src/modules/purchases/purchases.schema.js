import { z } from 'zod';
import { makeCrudSchemas } from '../common/crudSchema.js';
import { moneySchema } from '../../utils/money.js';

const objectId = z.string().regex(/^[a-f\d]{24}$/i);
const base = makeCrudSchemas({
  supplierId: objectId.optional(),
  items: z.array(z.object({
    productId: objectId,
    quantity: z.number().int().positive().max(100_000),
    unitCost: moneySchema,
  })).min(1).max(100),
  notes: z.string().trim().max(1000).optional(),
});
export const purchaseSchema = {
  ...base,
  update: z.object({
    params: z.object({ id: objectId }),
    body: z.object({
      status: z.enum(['received', 'cancelled']).optional(),
      notes: z.string().trim().max(1000).optional(),
    })
      .refine((value) => Object.keys(value).length > 0, 'At least one field is required'),
  }),
};
