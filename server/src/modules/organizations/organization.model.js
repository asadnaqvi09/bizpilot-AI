// Organization = tenant (ek business). Baqi saari collections orgId se isse jurti hain.

import mongoose from 'mongoose';
import { DEFAULT_SETTINGS } from '../../utils/orgSettings.js';

const organizationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    // slug register par naam se banta hai (+ random suffix), baad mein nahi badalta.
    slug: { type: String, required: true, lowercase: true, trim: true, unique: true },
    country: { type: String, uppercase: true }, // ISO code (register par chuna). Purane businesses mein khali ho sakta hai
    // Business ki settings: AI ke "aaj", reports, dashboard ke mahine aur paise ki shakal in se chalte hain.
    timezone: { type: String, default: DEFAULT_SETTINGS.timezone }, // IANA naam, jaise 'Asia/Karachi'
    currency: { type: String, default: DEFAULT_SETTINGS.currency, uppercase: true }, // ISO code, jaise 'PKR'
    locale: { type: String, default: DEFAULT_SETTINGS.locale }, // jaise 'en-PK'
  },
  { timestamps: true },
);

export const Organization = mongoose.model('Organization', organizationSchema);
