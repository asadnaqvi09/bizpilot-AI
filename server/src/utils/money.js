import { z } from 'zod';

// Sab amounts paisa mein hote hain: Rs 150.50 = 15050. Float (0.1 + 0.2) ka masla yahan nahi aata.
// Max Rs 100 million per amount, taake quantity ke saath multiply karke bhi number safe rahe.
export const MAX_PAISA = 10_000_000_000;

// API layer (zod): request mein sirf whole number paisa allowed hai.
export const moneySchema = z.number().int().nonnegative().max(MAX_PAISA);

// DB layer (mongoose): schema mein amount field ke liye. Pehle se ghalat data ko bhi rok deta hai.
export function moneyField(options = {}) {
  return {
    type: Number,
    min: 0,
    validate: {
      validator: Number.isSafeInteger,
      message: '{PATH} must be a whole number of paisa',
    },
    ...options,
  };
}
