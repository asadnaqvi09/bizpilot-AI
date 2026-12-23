// Sab errors yahan aate hain (Express 5 async errors khud yahan bhej deta hai). 5xx par detail client ko nahi jati.

import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  const statusCode = error.statusCode ?? (error.name === 'ValidationError' ? 400 : error.code === 11000 ? 409 : 500);
  const message =
    statusCode >= 500
      ? 'Internal server error'
      : error.code === 11000
        ? 'A record with this value already exists'
        : error.name === 'ValidationError'
          ? 'Stored data validation failed'
          : error.message;
  if (statusCode >= 500) logger.error({ err: error, method: req.method, path: req.originalUrl }, 'Request failed');

  res.status(statusCode).json({
    error: message,
    ...(error.details ? { details: error.details } : {}),
    ...(env.NODE_ENV !== 'production' && statusCode >= 500 ? { stack: error.stack } : {}),
  });
}
