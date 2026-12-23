// ?page&limit ko check karke { page, limit, skip } deta hai (limit max 100).

import { AppError } from './AppError.js';

export function getPagination(query) {
  const page = Number(query.page ?? 1);
  const limit = Number(query.limit ?? 20);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new AppError(400, 'page must be positive and limit must be between 1 and 100');
  }
  return { page, limit, skip: (page - 1) * limit };
}
