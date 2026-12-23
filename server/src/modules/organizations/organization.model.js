import mongoose from 'mongoose';

const organizationSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  slug: { type: String, required: true, lowercase: true, trim: true, unique: true },
}, { timestamps: true });

organizationSchema.index({ name: 1, slug: 1 }, { unique: true }); // Ensure unique name and slug combination
export const Organization = mongoose.model('Organization', organizationSchema);