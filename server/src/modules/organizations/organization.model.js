// Organization = tenant (ek business). Baqi saari collections orgId se isse jurti hain.

import mongoose from 'mongoose';

const organizationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    // slug register par naam se banta hai (+ random suffix), baad mein nahi badalta.
    slug: { type: String, required: true, lowercase: true, trim: true, unique: true },
  },
  { timestamps: true },
);

export const Organization = mongoose.model('Organization', organizationSchema);
