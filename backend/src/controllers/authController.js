import bcrypt from 'bcryptjs';
import { prisma } from '../prisma/client.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { signToken } from '../utils/jwt.js';
import { assertPassword, assertUsername, cleanString, normalizeEmail, normalizeUsername } from '../utils/sanitize.js';
import { publicUser } from '../utils/presenters.js';
import { ensureOfficialChatForUser } from '../services/officialService.js';
import { accountRemovalDetails } from './appealController.js';

export const register = asyncHandler(async (req, res) => {
  const username = normalizeUsername(req.body.username);
  const displayName = cleanString(req.body.displayName, 80);
  const email = normalizeEmail(req.body.email);
  const password = req.body.password;
  const confirmPassword = req.body.confirmPassword;

  if (!assertUsername(username)) throw new AppError('Username must be 3-32 characters and contain only letters, numbers, dots, or underscores');
  if (!displayName) throw new AppError('Display name is required');
  if (!email.includes('@')) throw new AppError('A valid email is required');
  if (!assertPassword(password)) throw new AppError('Password must be 8-128 characters');
  if (password !== confirmPassword) throw new AppError('Passwords do not match');
  if (username === 'arsmessage' || email === 'system@arsmessage.local') {
    throw new AppError('This username or email is reserved for the official ArsMessage account', 409, 'RESERVED_ACCOUNT');
  }

  const existing = await prisma.user.findFirst({ where: { OR: [{ username }, { email }] } });
  if (existing) throw new AppError('Username or email is already in use', 409, 'USER_EXISTS');

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: {
      username,
      displayName,
      email,
      passwordHash,
      privacy: { create: {} }
    },
    include: { privacy: true }
  });
  await ensureOfficialChatForUser(user.id);
  const token = signToken(user);
  res.status(201).json({ token, user: publicUser(user, { viewerId: user.id }) });
});

export const login = asyncHandler(async (req, res) => {
  const identifier = cleanString(req.body.identifier || req.body.email || '', 254).toLowerCase();
  const password = req.body.password || '';
  if (!identifier || !password) throw new AppError('Email/username and password are required');

  const user = await prisma.user.findFirst({
    where: { OR: [{ email: identifier }, { username: identifier }] },
    include: { privacy: true }
  });
  if (!user || user.isSystem || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
  }
  if (user.deletedAt) {
    const details = accountRemovalDetails(user, 'deleted', user.deletedReason);
    throw new AppError(details.message, 403, 'ACCOUNT_DELETED', details);
  }
  if (user.isBanned) {
    const details = accountRemovalDetails(user, 'banned', user.bannedReason);
    throw new AppError(details.message, 403, 'ACCOUNT_BANNED', details);
  }
  await prisma.user.update({ where: { id: user.id }, data: { online: true } });
  await ensureOfficialChatForUser(user.id);
  const token = signToken(user);
  res.json({ token, user: publicUser({ ...user, online: true }, { viewerId: user.id }) });
});

export const me = asyncHandler(async (req, res) => {
  await ensureOfficialChatForUser(req.user.id);
  const user = await prisma.user.findUnique({ where: { id: req.user.id }, include: { privacy: true } });
  res.json({ user: publicUser(user, { viewerId: req.user.id }) });
});

export const logout = asyncHandler(async (req, res) => {
  await prisma.user.update({ where: { id: req.user.id }, data: { online: false, lastSeen: new Date() } });
  res.json({ message: 'Logged out' });
});
