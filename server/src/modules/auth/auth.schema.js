// register/login ke zod schemas (strict: extra field = 400).

import { z } from 'zod';

const email = z.email();
const password = z.string().min(12).max(128);

export const registerSchema = z.object({
  body: z.strictObject({
    email,
    password,
    name: z.string().trim().min(1).max(120),
    organizationName: z.string().trim().min(1).max(120),
  }),
});

export const loginSchema = z.object({ body: z.strictObject({ email, password }) });
