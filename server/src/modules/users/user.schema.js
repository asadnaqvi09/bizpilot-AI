// User ke zod schemas. Role sirf admin/manager/staff; owner sirf register par banta hai.

import { z } from 'zod';
import { makeCrudSchemas } from '../common/crudSchema.js';

export const userSchema = makeCrudSchemas({
  name: z.string().trim().min(1).max(120),
  email: z.email(),
  password: z.string().min(12).max(128),
  role: z.enum(['admin', 'manager', 'staff']).optional(),
  isActive: z.boolean().optional(),
});

userSchema.update = z.object({
  params: z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) }),
  body: z
    .strictObject({
      name: z.string().trim().min(1).max(120).optional(),
      email: z.email().optional(),
      password: z.string().min(12).max(128).optional(),
      role: z.enum(['admin', 'manager', 'staff']).optional(),
      isActive: z.boolean().optional(),
    })
    .refine((value) => Object.keys(value).length > 0, 'At least one field is required'),
});
