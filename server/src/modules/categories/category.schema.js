// Category ki fields ke zod schemas.

import { z } from 'zod';
import { makeCrudSchemas } from '../common/crudSchema.js';

export const categorySchema = makeCrudSchemas({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500).optional(),
});
