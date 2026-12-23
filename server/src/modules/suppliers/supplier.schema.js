// Supplier ki fields ke zod schemas.

import { z } from 'zod';
import { makeCrudSchemas } from '../common/crudSchema.js';

export const supplierSchema = makeCrudSchemas({
  name: z.string().trim().min(1).max(160),
  email: z.email().optional(),
  phone: z.string().trim().max(40).optional(),
  address: z.string().trim().max(500).optional(),
});
