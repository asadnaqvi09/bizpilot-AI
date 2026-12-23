import { verifyAccessToken } from '../utils/tokens.js';
import { AppError } from '../utils/AppError.js';

export function authenticate(req, res, next) {
  const authorization = req.get('authorization');
  if (!authorization?.startsWith('Bearer ')) {
    return next(new AppError(401, 'Authentication required'));
  }

  try {
    const claims = verifyAccessToken(authorization.slice(7));
    if (typeof claims === 'string' || !claims.sub || !claims.orgId || !claims.role) {
      throw new Error('Invalid token claims');
    }
    req.auth = { userId: claims.sub, orgId: claims.orgId, role: claims.role };
    return next();
  } catch {
    return next(new AppError(401, 'Invalid or expired access token'));
  }
}
