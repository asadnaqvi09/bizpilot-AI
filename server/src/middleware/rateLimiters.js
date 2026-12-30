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

// Document upload: bhari kaam hai (parse + chunk), is liye 15 minute mein 10 uploads per user.
export const uploadRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  keyGenerator: (req) => String(req.auth?.userId ?? 'anonymous'),
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many uploads. Please wait a few minutes.' },
});

// Reports: bhari aggregation hoti hai, is liye 15 minute mein 120 requests per user (CSV export bhi isi mein).
export const reportRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  keyGenerator: (req) => String(req.auth?.userId ?? 'anonymous'),
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many report requests. Please wait a few minutes.' },
});

// "Check now": scan bhari hai, is liye 15 minute mein 10 dafa per user.
export const anomalyScanRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  keyGenerator: (req) => String(req.auth?.userId ?? 'anonymous'),
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many checks. Please wait a few minutes.' },
});

// Invoice scan: har scan AI ko jata hai, is liye 15 minute mein 20 per user (roz ki AI limit alag se lagti hai).
export const invoiceScanRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  keyGenerator: (req) => String(req.auth?.userId ?? 'anonymous'),
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many invoice scans. Please wait a few minutes.' },
});
