// Organization update ka zod schema: naam aur business ki settings (timezone, currency, locale).

import { z } from 'zod';
import { isValidCurrency, isValidLocale, isValidTimeZone } from '../../utils/orgSettings.js';

// slug stable rehta hai. Kam az kam ek field chahiye.
export const organizationSchema = {
  update: z.object({
    body: z
      .strictObject({
        name: z.string().trim().min(1).max(120).optional(),
        timezone: z
          .string()
          .trim()
          .refine(isValidTimeZone, 'Unknown time zone (use a name like Asia/Karachi)')
          .optional(),
        currency: z
          .string()
          .trim()
          .toUpperCase()
          .refine(isValidCurrency, 'Unsupported currency (it must use 2 decimal places, like PKR, USD, EUR)')
          .optional(),
        locale: z.string().trim().refine(isValidLocale, 'Invalid locale (example: en-PK)').optional(),
      })
      .refine((body) => Object.keys(body).length > 0, { message: 'Nothing to update' }),
  }),
};
