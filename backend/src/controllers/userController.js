import { prisma } from '../prisma/client.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { publicUser } from '../utils/presenters.js';
import { assertUsername, cleanString, normalizeUsername } from '../utils/sanitize.js';
import { publicUploadPath } from '../utils/storage.js';
import { areContacts } from '../services/socialService.js';

export const searchUsers = asyncHandler(async (req, res) => {
  const q = cleanString(req.query.q || '', 80);
  if (!q) return res.json({ users: [] });
  const users = await prisma.user.findMany({
    where: {
      id: { not: req.user.id },
      deletedAt: null,
      isBanned: false,
      isSystem: false,
      OR: [
        { displayName: { contains: q } },
        { AND: [{ username: { contains: q.toLowerCase() } }, { privacy: { is: { discoverByUsername: true } } }] }
      ]
    },
    include: { privacy: true },
    take: 25,
    orderBy: { displayName: 'asc' }
  });
  const result = [];
  for (const user of users) result.push(publicUser(user, { viewerId: req.user.id, isContact: await areContacts(user.id, req.user.id) }));
  res.json({ users: result });
});

export const getUser = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.params.id }, include: { privacy: true } });
  if (!user || ((user.deletedAt || user.isBanned) && user.id !== req.user.id)) throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  res.json({ user: publicUser(user, { viewerId: req.user.id, isContact: await areContacts(user.id, req.user.id) }) });
});

export const updateMe = asyncHandler(async (req, res) => {
  const data = {};
  if (req.body.username !== undefined) {
    const username = normalizeUsername(req.body.username);
    if (!assertUsername(username)) throw new AppError('Invalid username');
    const exists = await prisma.user.findFirst({ where: { username, id: { not: req.user.id } } });
    if (exists) throw new AppError('Username is already taken', 409, 'USERNAME_TAKEN');
    data.username = username;
  }
  if (req.body.displayName !== undefined) data.displayName = cleanString(req.body.displayName, 80);
  if (req.body.bio !== undefined) data.bio = cleanString(req.body.bio, 600);
  if (req.body.statusText !== undefined) data.statusText = cleanString(req.body.statusText, 120);
  if (req.body.birthDate !== undefined) {
    const value = String(req.body.birthDate || '').trim();
    data.birthDate = value ? new Date(value) : null;
    if (value && Number.isNaN(data.birthDate.getTime())) throw new AppError('Invalid birth date');
  }
  if (req.body.language !== undefined) {
    const language = cleanString(req.body.language, 12).toLowerCase();
    data.language = ['ru', 'en', 'uk', 'kk'].includes(language) ? language : 'ru';
  }
  const user = await prisma.user.update({ where: { id: req.user.id }, data, include: { privacy: true } });
  res.json({ user: publicUser(user, { viewerId: req.user.id }) });
});

export const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('Avatar file is required');
  const avatarUrl = publicUploadPath('avatars', req.file.filename);
  const user = await prisma.user.update({ where: { id: req.user.id }, data: { avatarUrl }, include: { privacy: true } });
  res.json({ user: publicUser(user, { viewerId: req.user.id }) });
});

export const removeAvatar = asyncHandler(async (req, res) => {
  const user = await prisma.user.update({ where: { id: req.user.id }, data: { avatarUrl: null }, include: { privacy: true } });
  res.json({ user: publicUser(user, { viewerId: req.user.id }) });
});
