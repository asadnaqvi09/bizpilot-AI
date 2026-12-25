// Adhoori registration: user ne form bhar diya magar email ki OTP verify nahi hui. Asli User/Organization tab banta hai jab OTP sahi ho.
// Yahan password PLAIN nahi, argon2 hash rakha jata hai. OTP bhi plain nahi: HMAC hash (otpHash).
// expireAt par TTL index hai: Mongo khud purani pending rows delete kar deta hai.

import mongoose from 'mongoose';

const pendingRegistrationSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      unique: true,
    },
    organizationName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    passwordHash: { type: String, required: true },
    otpHash: { type: String, default: null }, // null = OTP band (galat koshishen zyada ho gayin), naya code mangwana hoga
    otpExpiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 }, // is OTP par ghalat koshishen
    lastSentAt: { type: Date, required: true }, // resend cooldown ke liye
    sendCount: { type: Number, default: 1 }, // is window mein kitni dafa OTP bheja
    sendWindowStart: { type: Date, required: true },
    expireAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true },
);

export const PendingRegistration = mongoose.model('PendingRegistration', pendingRegistrationSchema);
