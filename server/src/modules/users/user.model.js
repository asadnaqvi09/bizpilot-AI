// User collection. passwordHash select:false hai (query mein tab tak nahi aata jab tak +passwordHash na maango).

import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    // unique poori DB mein: login sirf email se hota hai, is liye ek email = ek hi organization.
    email: { type: String, required: true, lowercase: true, trim: true, unique: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['owner', 'admin', 'manager', 'staff'], default: 'staff' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

userSchema.index({ orgId: 1, createdAt: -1 }); // GET /users isi order mein parhta hai
export const User = mongoose.model('User', userSchema);
