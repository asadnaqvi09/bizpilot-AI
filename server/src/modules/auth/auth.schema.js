// register/login ke zod schemas (strict: extra field = 400).

import { z } from 'zod';

const email = z.email();
const password = z.string().min(12).max(128);

// Step 1: details + OTP bhejna
export const registerStartSchema = z.object({
  body: z.strictObject({
    email,
    password,
    name: z.string().trim().min(1).max(120),
    organizationName: z.string().trim().min(1).max(120),
  }),
});

export const loginSchema = z.object({
  body: z.strictObject({ email, password }),
});

export const registerResendSchema = z.object({
  body: z.strictObject({ email }),
});

// Step 2: 4 digit code (sirf ginti ke akshar)
export const registerVerifySchema = z.object({
  body: z.strictObject({
    email,
    otp: z.string().regex(/^\d{4}$/, 'Code must be 4 digits'),
  }),
});
