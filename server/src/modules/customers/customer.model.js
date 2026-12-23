// Customer collection (sales mein customerId ke tor par use hota hai).

import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema(
  {
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    email: { type: String, lowercase: true, trim: true },
    phone: { type: String, trim: true, maxlength: 40 },
    address: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true },
);

customerSchema.index({ orgId: 1, createdAt: -1 });
export const Customer = mongoose.model('Customer', customerSchema);
