// Organization update ka zod schema (sirf name).

import { z } from 'zod';

// Sirf naam badal sakta hai. slug stable rehta hai.
export const organizationSchema = {
  update: z.object({ body: z.strictObject({ name: z.string().trim().min(1).max(120) }) }),
};
