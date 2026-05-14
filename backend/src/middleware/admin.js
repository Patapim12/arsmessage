import { AppError } from '../utils/AppError.js';

export function requireAdmin(req, _res, next) {
  if (!req.user?.isAdmin || req.user?.deletedAt) {
    return next(new AppError('Admin access required', 403, 'ADMIN_REQUIRED'));
  }
  next();
}
