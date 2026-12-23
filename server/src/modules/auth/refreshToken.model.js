// Refresh tokens (sirf hash). familyId = ek login ki chain; reuse detect hone par poori family band.

import mongoose from 'mongoose';

const refreshTokenSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
    // Ek login se shuru hone wali poori token chain (rotate hote hue) ek familyId share karti hai.
    familyId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    tokenHash: { type: String, required: true, unique: true, select: false },
    expiresAt: { type: Date, required: true, index: { expires: 0 } }, // TTL: expiry par Mongo khud delete kar deta hai
    revokedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const RefreshToken = mongoose.model('RefreshToken', refreshTokenSchema);
