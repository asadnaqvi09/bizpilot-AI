// AI endpoints ke zod schemas. Sawal ki lambai ki hadd hai, taake koi bhari text bhej kar tokens na khaye.

import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i);

export const chatSchema = z.object({
  body: z.strictObject({
    message: z.string().trim().min(1).max(2000),
    conversationId: objectId.optional(), // na do to nayi chat shuru hoti hai
  }),
});

export const listConversationsSchema = z.object({
  query: z
    .object({
      page: z.coerce.number().int().positive().optional(),
      limit: z.coerce.number().int().min(1).max(100).optional(),
    })
    .default({}),
});

export const conversationIdSchema = z.object({
  params: z.object({ id: objectId }),
});