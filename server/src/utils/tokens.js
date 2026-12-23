// Access token (JWT, chhota) aur refresh token (random string, DB mein sirf hash) ke helpers.

import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const ALGORITHM = 'HS256';
const ISSUER = 'bizpilot-api';
const AUDIENCE = 'bizpilot-app';

export function createAccessToken(user) {
  return jwt.sign({ orgId: user.orgId.toString() }, env.JWT_ACCESS_SECRET, {
    subject: user.id,
    expiresIn: env.ACCESS_TOKEN_TTL,
    algorithm: ALGORITHM,
    issuer: ISSUER,
    audience: AUDIENCE,
  });
}

export function createRefreshToken() {
  return randomBytes(48).toString('base64url');
}

export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: [ALGORITHM], issuer: ISSUER, audience: AUDIENCE });
}
