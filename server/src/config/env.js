// .env ko zod se validate karta hai. Galat ya missing value par server start hi nahi hota.
// Baqi poora code process.env ki jagah yahan ka `env` object import karta hai.

import 'dotenv/config';
import { z } from 'zod';

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    MONGODB_URI: z.string().min(1),
    JWT_ACCESS_SECRET: z.string().min(32),
    ACCESS_TOKEN_TTL: z.string().default('15m'),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),
    CORS_ORIGIN: z
      .string()
      .default('http://localhost:5173')
      .refine(
        (value) => !value.split(',').some((origin) => origin.trim() === '*'),
        'CORS_ORIGIN cannot be * (cookies need explicit origins)',
      ),
    COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
    TRUST_PROXY: z.coerce.number().int().min(0).default(0), // kitne proxy hop ke peeche (Render/Railway = 1, local = 0)
    // Email (registration OTP). Development mein SMTP_HOST khali chhor sakte ho: OTP terminal mein chhap jata hai.
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    SMTP_SECURE: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),
    MAIL_FROM: z.string().default('BizPilot AI <no-reply@bizpilot.local>'),
    AI_PROVIDER_ORDER: z
      .string()
      .default('gemini,groq')
      .transform((value) =>
        value
          .split(',')
          .map((name) => name.trim())
          .filter(Boolean),
      )
      .refine(
        (names) => names.every((name) => ['gemini', 'groq'].includes(name)),
        'AI_PROVIDER_ORDER can only contain gemini and groq',
      ),
    GEMINI_API_KEY: z.string().optional(),
    GEMINI_MODEL: z.string().default('gemini-2.5-flash'),
    GEMINI_EMBEDDING_MODEL: z.string().min(1).default('gemini-embedding-001'),
    GROQ_API_KEY: z.string().optional(),
    GROQ_MODEL: z.string().default('llama-3.3-70b-versatile'),
    AI_REQUEST_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).default(30000),
    AI_DAILY_LIMIT_PER_USER: z.coerce.number().int().min(1).default(50),
    AI_DAILY_LIMIT_PER_ORG: z.coerce.number().int().min(1).default(300),
  })
  .superRefine((value, context) => {
    // Production mein email service ke baghair OTP kisi tak nahi pohanchega
    if (value.NODE_ENV === 'production' && !value.SMTP_HOST) {
      context.addIssue({
        code: 'custom',
        path: ['SMTP_HOST'],
        message: 'SMTP_HOST is required in production (registration OTP email)',
      });
    }
  });

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error('Invalid environment configuration:', result.error.issues);
  process.exit(1);
}

export const env = result.data;
