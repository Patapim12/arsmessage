import { prisma } from '../prisma/client.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { publicUser } from '../utils/presenters.js';

export const listBlocks = asyncHandler(async (req, res) => {
  const blocks = await prisma.blockedUser.findMany({ where: { ownerId: req.user.id }, include: { blocked: { include: { privacy: true } } }, orderBy: { createdAt: 'desc' } });
  res.json({ blocks: blocks.map((b) => ({ id: b.id, createdAt: b.createdAt, user: publicUser(b.blocked, { viewerId: req.user.id }) })) });
});

export const addBlock = asyncHandler(async (req, res) => {
  if (req.params.userId === req.user.id) throw new AppError('You cannot block yourself');
  const target = await prisma.user.findUnique({ where: { id: req.params.userId } });
  if (!target || target.isSystem) throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  const block = await prisma.blockedUser.upsert({
    where: { ownerId_blockedId: { ownerId: req.user.id, blockedId: req.params.userId } },
    create: { ownerId: req.user.id, blockedId: req.params.userId },
    update: {}
  });
  res.status(201).json({ block });
});

export const removeBlock = asyncHandler(async (req, res) => {
  await prisma.blockedUser.deleteMany({ where: { ownerId: req.user.id, blockedId: req.params.userId } });
  res.json({ message: 'User unblocked' });
});
