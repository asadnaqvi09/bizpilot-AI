// Category collection (products ko group karne ke liye). Naam org ke andar unique.

import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true },
);

categorySchema.index({ orgId: 1, createdAt: -1 });
export const Category = mongoose.model('Category', categorySchema);
