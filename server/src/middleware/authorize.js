import { hasPermission } from '../config/permissions.js';
import { AppError } from '../utils/AppError.js';

export function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.auth || !hasPermission(req.auth.role, permission)) {
      return next(new AppError(403, 'You do not have permission to perform this action'));
    }
    return next();
  };
}
