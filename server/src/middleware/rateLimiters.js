// Rate limits: auth (login/register, sakht), refresh, aur poori API par aam limit.

import { rateLimit } from 'express-rate-limit';

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Try again later.' },
});

export const refreshRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many refresh attempts. Try again later.' },
});

export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many requests. Try again later.' },
});

// OTP verify ke liye alag (IP ke hisaab se). Asli hifazat email ke hisaab se attempts counter (5) hai; ye bas extra parat hai.
export const otpRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many verification attempts. Try again later.' },
});

// AI chat: har user ke hisaab se 15 minute mein 30 sawal (roz ki asli limit usage.service mein hai).
// Ye route par authenticate ke BAAD lagta hai, is liye req.auth maujood hota hai.
export const aiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  keyGenerator: (req) => String(req.auth?.userId ?? 'anonymous'),
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many AI requests. Please wait a few minutes.' },
});
