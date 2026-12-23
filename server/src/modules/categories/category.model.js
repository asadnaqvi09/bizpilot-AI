import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema({
  orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, trim: true, maxlength: 500 },
}, { timestamps: true });

categorySchema.index({ orgId: 1, name: 1 }, { unique: true });
export const Category = mongoose.model('Category', categorySchema);
