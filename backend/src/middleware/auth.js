import { prisma } from '../prisma/client.js';
import { verifyToken } from '../utils/jwt.js';
import { AppError } from '../utils/AppError.js';
import { accountRemovalDetails } from '../controllers/appealController.js';

export async function requireAuth(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) throw new AppError('Authentication required', 401, 'AUTH_REQUIRED');
    const payload = verifyToken(token);
    const user = await prisma.user.findUnique({ where: { id: payload.sub }, include: { privacy: true } });
    if (!user) throw new AppError('User not found', 401, 'AUTH_INVALID');
    if (user.deletedAt) {
      const details = accountRemovalDetails(user, 'deleted', user.deletedReason);
      throw new AppError(details.message, 403, 'ACCOUNT_DELETED', details);
    }
    if (user.isBanned) {
      const details = accountRemovalDetails(user, 'banned', user.bannedReason);
      throw new AppError(details.message, 403, 'ACCOUNT_BANNED', details);
    }
    req.user = user;
    next();
  } catch (error) {
    next(error instanceof AppError ? error : new AppError('Invalid or expired token', 401, 'AUTH_INVALID'));
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (token) {
      const payload = verifyToken(token);
      const user = await prisma.user.findUnique({ where: { id: payload.sub }, include: { privacy: true } });
      req.user = user?.deletedAt || user?.isBanned ? null : user;
    }
  } catch {}
  next();
}
