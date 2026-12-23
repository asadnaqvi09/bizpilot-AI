// Har protected route ka pehla gate: token verify + user DB se check. Nateeja `req.auth` = { userId, orgId, role }.
// orgId hamesha yahin se aata hai, request body se kabhi nahi (tenant isolation ki buniyad).

import { User } from '../modules/users/user.model.js';
import { verifyAccessToken } from '../utils/tokens.js';
import { AppError } from '../utils/AppError.js';

// Token sirf batata hai "kaun" (sub) aur "kis org ka" (orgId). Role aur isActive har request par DB se aate hain,
// taake role change ya deactivate foran lagu ho (15 minute intezar nahi).
export async function authenticate(req, res, next) {
  const authorization = req.get('authorization');
  if (!authorization?.startsWith('Bearer ')) {
    return next(new AppError(401, 'Authentication required'));
  }
  let claims;
  try {
    claims = verifyAccessToken(authorization.slice(7));
  } catch {
    return next(new AppError(401, 'Invalid or expired access token'));
  }
  if (typeof claims === 'string' || !claims.sub || !claims.orgId) {
    return next(new AppError(401, 'Invalid or expired access token'));
  }
  // orgId bhi filter mein hai: token mein org ke saath match na karne wala user nahi milega.
  const user = await User.findOne({
    _id: claims.sub,
    orgId: claims.orgId,
    isActive: true,
  })
    .select('role')
    .lean();
  if (!user) return next(new AppError(401, 'Account is unavailable'));
  req.auth = { userId: claims.sub, orgId: claims.orgId, role: user.role };
  return next();
}
