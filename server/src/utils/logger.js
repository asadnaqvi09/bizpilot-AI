// pino logger. redact ki wajah se password/token/cookie logs mein nahi jate.

import pino from 'pino';
import { env } from '../config/env.js';

export const logger = pino({
  level: env.NODE_ENV === 'production' ? 'info' : 'debug',
  redact: {
    paths: [
      'password',
      '*.password',
      'req.body.password',
      'req.body.token',
      'authorization',
      'req.headers.authorization',
      'refreshToken',
      '*.refreshToken',
      'token',
      '*.token',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
    ],
    censor: '[REDACTED]',
  },
  ...(env.NODE_ENV !== 'production' ? { transport: { target: 'pino-pretty' } } : {}),
});
