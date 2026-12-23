// requirePermission('x:y') = route par check. assertPermission(req, 'x:y') = controller ke andar check.

import { hasPermission } from '../config/permissions.js';
import { AppError } from '../utils/AppError.js';

// Controller ke andar use hota hai: permission na ho to 403 throw karta hai.
export function assertPermission(req, permission) {
  if (!req.auth || !hasPermission(req.auth.role, permission)) {
    throw new AppError(403, 'You do not have permission to perform this action');
  }
}

// Route par lagta hai: requirePermission('product:write')
export function requirePermission(permission) {
  return (req, res, next) => {
    try {
      assertPermission(req, permission);
      next();
    } catch (error) {
      next(error);
    }
  };
}
