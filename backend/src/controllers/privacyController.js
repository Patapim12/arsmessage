import { prisma } from '../prisma/client.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const visibilityFields = ['onlineVisibility', 'lastSeenVisibility', 'profilePhotoVisibility', 'emailVisibility', 'birthDateVisibility', 'bioVisibility', 'messagePermission', 'invitePermission', 'forwardPermission'];
const boolFields = ['readReceipts', 'typingIndicators', 'discoverByUsername'];
const allowedVisibility = new Set(['EVERYONE', 'CONTACTS', 'NOBODY']);

export const getPrivacy = asyncHandler(async (req, res) => {
  const privacy = await prisma.privacySettings.upsert({ where: { userId: req.user.id }, create: { userId: req.user.id }, update: {} });
  res.json({ privacy });
});

export const updatePrivacy = asyncHandler(async (req, res) => {
  const data = {};
  for (const field of visibilityFields) {
    if (req.body[field] && allowedVisibility.has(req.body[field])) data[field] = req.body[field];
  }
  for (const field of boolFields) {
    if (req.body[field] !== undefined) data[field] = Boolean(req.body[field]);
  }
  const privacy = await prisma.privacySettings.upsert({ where: { userId: req.user.id }, create: { userId: req.user.id, ...data }, update: data });
  res.json({ privacy });
});
