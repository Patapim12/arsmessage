import { prisma } from '../prisma/client.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { cleanString, normalizeEmail } from '../utils/sanitize.js';
import { publicUser } from '../utils/presenters.js';

function appealPayload(appeal) {
  return {
    id: appeal.id,
    userId: appeal.userId,
    username: appeal.username,
    displayName: appeal.displayName,
    email: appeal.email,
    reason: appeal.reason,
    message: appeal.message,
    status: appeal.status,
    adminNote: appeal.adminNote,
    resolvedAt: appeal.resolvedAt,
    createdAt: appeal.createdAt,
    updatedAt: appeal.updatedAt,
    user: appeal.user ? publicUser(appeal.user, { viewerId: appeal.user.id, revealDeleted: true }) : null,
    resolvedBy: appeal.resolvedBy ? publicUser(appeal.resolvedBy, { viewerId: appeal.resolvedBy.id, revealDeleted: true }) : null
  };
}

export function accountRemovalDetails(user, kind = 'deleted', reason = '') {
  const normalizedKind = kind === 'banned' ? 'banned' : 'deleted';
  const message = normalizedKind === 'banned'
    ? 'Ваш аккаунт заблокирован. Можно подать апелляцию.'
    : 'Ваш аккаунт удалён. Можно подать апелляцию.';
  return {
    kind: normalizedKind,
    message,
    reason: cleanString(reason || user?.bannedReason || user?.deletedReason || '', 500),
    appealAllowed: true,
    appealPath: '/account-removed',
    user: user ? {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      email: user.email
    } : null
  };
}

export const createAccountAppeal = asyncHandler(async (req, res) => {
  const message = cleanString(req.body.message || '', 2000);
  if (message.length < 8) throw new AppError('Appeal text must be at least 8 characters', 400, 'APPEAL_MESSAGE_SHORT');

  const userId = cleanString(req.body.userId || req.body.user?.id || '', 120);
  const existingUser = userId ? await prisma.user.findUnique({ where: { id: userId }, include: { privacy: true } }).catch(() => null) : null;
  const email = normalizeEmail(req.body.email || req.body.user?.email || existingUser?.email || '');
  const username = cleanString(req.body.username || req.body.user?.username || existingUser?.username || '', 80).toLowerCase();
  const displayName = cleanString(req.body.displayName || req.body.user?.displayName || existingUser?.displayName || '', 120);
  const reason = cleanString(req.body.reason || existingUser?.deletedReason || existingUser?.bannedReason || '', 500);

  const openAppeal = existingUser ? await prisma.accountAppeal.findFirst({
    where: { userId: existingUser.id, status: { in: ['OPEN', 'REVIEWED'] } },
    orderBy: { createdAt: 'desc' }
  }) : null;

  if (openAppeal) {
    const appeal = await prisma.accountAppeal.update({
      where: { id: openAppeal.id },
      data: { message, email: email || openAppeal.email, username: username || openAppeal.username, displayName: displayName || openAppeal.displayName, reason: reason || openAppeal.reason, status: 'OPEN' },
      include: { user: { include: { privacy: true } }, resolvedBy: { include: { privacy: true } } }
    });
    return res.status(200).json({ appeal: appealPayload(appeal), message: 'Appeal updated and sent to ArsMessage admins' });
  }

  const appeal = await prisma.accountAppeal.create({
    data: {
      userId: existingUser?.id || null,
      username: username || null,
      displayName: displayName || null,
      email: email || null,
      reason: reason || null,
      message
    },
    include: { user: { include: { privacy: true } }, resolvedBy: { include: { privacy: true } } }
  });
  res.status(201).json({ appeal: appealPayload(appeal), message: 'Appeal sent to ArsMessage admins' });
});

export const listAccountAppeals = asyncHandler(async (req, res) => {
  const status = cleanString(req.query.status || '', 40).toUpperCase();
  const appeals = await prisma.accountAppeal.findMany({
    where: status ? { status } : {},
    include: { user: { include: { privacy: true } }, resolvedBy: { include: { privacy: true } } },
    orderBy: { createdAt: 'desc' },
    take: 300
  });
  res.json({ appeals: appeals.map(appealPayload) });
});

export const updateAccountAppeal = asyncHandler(async (req, res) => {
  const status = cleanString(req.body.status || 'REVIEWED', 40).toUpperCase();
  if (!['OPEN', 'REVIEWED', 'APPROVED', 'REJECTED', 'CLOSED'].includes(status)) {
    throw new AppError('Unknown appeal status', 400, 'BAD_APPEAL_STATUS');
  }
  const adminNote = cleanString(req.body.adminNote || '', 1000);
  const restoreAccount = Boolean(req.body.restoreAccount);

  const existing = await prisma.accountAppeal.findUnique({ where: { id: req.params.appealId }, include: { user: true } });
  if (!existing) throw new AppError('Appeal not found', 404, 'APPEAL_NOT_FOUND');

  if (restoreAccount && existing.userId) {
    await prisma.user.update({
      where: { id: existing.userId },
      data: { deletedAt: null, deletedReason: null, isBanned: false, bannedAt: null, bannedReason: null }
    });
  }

  const appeal = await prisma.accountAppeal.update({
    where: { id: existing.id },
    data: {
      status,
      adminNote: adminNote || null,
      resolvedAt: ['APPROVED', 'REJECTED', 'CLOSED'].includes(status) ? new Date() : null,
      resolvedById: ['APPROVED', 'REJECTED', 'CLOSED'].includes(status) ? req.user.id : null
    },
    include: { user: { include: { privacy: true } }, resolvedBy: { include: { privacy: true } } }
  });

  if (restoreAccount && appeal.userId) {
    const io = req.app.get('io');
    io?.to(`user:${appeal.userId}`).emit('user:updated', appeal.user ? publicUser(appeal.user, { viewerId: appeal.userId }) : null);
  }

  res.json({ appeal: appealPayload(appeal) });
});
