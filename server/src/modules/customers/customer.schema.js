// Customer ki fields ke zod schemas.

import { z } from 'zod';
import { makeCrudSchemas } from '../common/crudSchema.js';

export const customerSchema = makeCrudSchemas({
  name: z.string().trim().min(1).max(160),
  // '' ka matlab "email saaf karo" (edit mein); create par client khali field bhejta hi nahi
  email: z.union([z.email(), z.literal('')]).optional(),
  phone: z.string().trim().max(40).optional(),
  address: z.string().trim().max(500).optional(),
});
