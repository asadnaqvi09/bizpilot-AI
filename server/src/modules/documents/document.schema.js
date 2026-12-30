// Documents ke zod schemas. Upload ki body multipart hoti hai, uska check upload.middleware aur service karte hain.

import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i);

export const listDocumentsSchema = z.object({
  query: z
    .object({
      page: z.coerce.number().int().positive().optional(),
      limit: z.coerce.number().int().min(1).max(100).optional(),
    })
    .default({}),
});

export const documentIdSchema = z.object({
  params: z.object({ id: objectId }),
});

export const searchDocumentsSchema = z.object({
  query: z.object({ q: z.string().trim().min(2).max(300) }),
});