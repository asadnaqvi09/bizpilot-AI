import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, lowercase: true, trim: true, unique: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['owner', 'admin', 'manager', 'staff'], default: 'staff' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

userSchema.index({ orgId: 1, email: 1 }, { unique: true }); // Ensure unique email per organization
export const User = mongoose.model('User', userSchema);
