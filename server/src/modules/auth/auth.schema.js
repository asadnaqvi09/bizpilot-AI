import { z } from 'zod';

const credentials = z.object({
  email: z.email(),
  password: z.string().min(12).max(128),
});

export const registerSchema = z.object({
  body: credentials.extend({
    name: z.string().trim().min(1).max(120),
    organizationName: z.string().trim().min(1).max(120),
  }),
});

export const loginSchema = z.object({ body: credentials });
