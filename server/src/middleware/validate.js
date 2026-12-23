// Zod schema se body/query/params check karta hai. Saaf data `req.validated` mein jata hai.
// Controller/service sirf req.validated use karte hain, req.body nahi.

import { AppError } from '../utils/AppError.js';

export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse({
      body: req.body,
      query: req.query,
      params: req.params,
    });
    if (!result.success) {
      return next(new AppError(400, 'Request validation failed', result.error.issues));
    }
    req.validated = result.data;
    return next();
  };
}
