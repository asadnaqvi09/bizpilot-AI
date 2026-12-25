// 4 digit OTP ke helpers. OTP kabhi database mein plain nahi jata: HMAC-SHA256 hash (email ke saath mila kar) rakhte hain,
// taake ek email ka hash doosre email par kaam na kare. Compare constant-time hota hai.
// Key JWT_ACCESS_SECRET se nikalti hai (alag se naya secret maangne ki zaroorat nahi).

import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';

export const OTP_LENGTH = 4;
export const OTP_TTL_SECONDS = 10 * 60; // OTP 10 minute chalta hai
export const OTP_MAX_ATTEMPTS = 5; // itni ghalat koshishon ke baad OTP band
export const OTP_RESEND_COOLDOWN_SECONDS = 60; // naya OTP mangwane se pehle intezar
export const OTP_MAX_SENDS_PER_HOUR = 5; // ek email ko ghante mein itne OTP

const KEY = createHmac('sha256', env.JWT_ACCESS_SECRET).update('bizpilot-otp-v1').digest();

export function generateOtp() {
  // randomInt crypto-secure hai (Math.random nahi)
  return String(randomInt(0, 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, '0');
}

export function hashOtp(email, otp) {
  return createHmac('sha256', KEY).update(`${email.toLowerCase()}:${otp}`).digest('hex');
}

export function otpMatches(email, otp, storedHash) {
  if (!storedHash) return false;
  const a = Buffer.from(hashOtp(email, otp), 'hex');
  const b = Buffer.from(storedHash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}
