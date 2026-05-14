import { prisma } from '../prisma/client.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { cleanString } from '../utils/sanitize.js';
import { publicUser, presentMessage } from '../utils/presenters.js';
import { chatInclude, decorateChat, emitChatUpdate, emitMessageToChatAndMembers } from '../services/chatService.js';
import { ensureOfficialChatsForAllUsers, sendOfficialNoticeToUsers, sendSystemMessage } from '../services/officialService.js';
import { accountRemovalDetails } from './appealController.js';

function adminUser(user) {
  const pub = publicUser(user, { viewerId: user.id, revealDeleted: true });
  return {
    ...pub,
    email: user.email,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    birthDate: user.birthDate,
    language: user.language,
    deleted: Boolean(user.deletedAt),
    deletedAt: user.deletedAt,
    deletedReason: user.deletedReason,
    banned: Boolean(user.isBanned),
    bannedAt: user.bannedAt,
    bannedReason: user.bannedReason
  };
}

async function emitAllChatsForUser(io, userId) {
  if (!io) return;
  const memberships = await prisma.chatMember.findMany({ where: { userId }, select: { chatId: true } });
  for (const membership of memberships) await emitChatUpdate(io, membership.chatId).catch(() => {});
}

export const getAdminStats = asyncHandler(async (_req, res) => {
  const [users, deletedUsers, bannedUsers, chats, deletedChats, channels, messages, appeals, openAppeals] = await Promise.all([
    prisma.user.count({ where: { isSystem: false } }),
    prisma.user.count({ where: { isSystem: false, deletedAt: { not: null } } }),
    prisma.user.count({ where: { isSystem: false, isBanned: true } }),
    prisma.chat.count(),
    prisma.chat.count({ where: { isDeleted: true } }),
    prisma.chat.count({ where: { type: 'CHANNEL' } }),
    prisma.message.count(),
    prisma.accountAppeal.count(),
    prisma.accountAppeal.count({ where: { status: 'OPEN' } })
  ]);
  res.json({ stats: { users, deletedUsers, bannedUsers, chats, deletedChats, channels, messages, appeals, openAppeals } });
});

export const listAdminUsers = asyncHandler(async (req, res) => {
  const includeDeleted = String(req.query.includeDeleted || 'true') === 'true';
  const users = await prisma.user.findMany({
    where: { isSystem: false, ...(includeDeleted ? {} : { deletedAt: null, isBanned: false }) },
    include: { privacy: true },
    orderBy: { createdAt: 'desc' },
    take: 300
  });
  res.json({ users: users.map(adminUser) });
});

export const listAdminChats = asyncHandler(async (req, res) => {
  const includeDeleted = String(req.query.includeDeleted || 'true') === 'true';
  const type = req.query.type ? String(req.query.type).toUpperCase() : null;
  const chats = await prisma.chat.findMany({
    where: { ...(includeDeleted ? {} : { isDeleted: false }), ...(type ? { type } : {}) },
    include: chatInclude,
    orderBy: { updatedAt: 'desc' },
    take: 300
  });
  const decorated = await Promise.all(chats.map((chat) => decorateChat(chat, req.user.id).catch(() => ({
    id: chat.id,
    type: chat.type,
    title: chat.isDeleted ? (chat.type === 'CHANNEL' ? 'Deleted Channel' : 'Deleted Chat') : (chat.title || (chat.type === 'OFFICIAL' ? 'ArsMessage' : chat.type === 'CHANNEL' ? 'Channel' : 'Chat')),
    avatarUrl: chat.isDeleted ? null : chat.avatarUrl,
    avatarKind: chat.isDeleted ? 'ghost' : null,
    description: chat.description,
    isOfficial: chat.isOfficial,
    isDeleted: chat.isDeleted,
    deletedAt: chat.deletedAt,
    deletedReason: chat.deletedReason,
    createdAt: chat.createdAt,
    updatedAt: chat.updatedAt,
    members: chat.members.map((m) => ({ id: m.id, userId: m.userId, role: m.role, user: publicUser(m.user, { viewerId: req.user.id }) })),
    lastMessage: chat.messages?.[0] ? presentMessage(chat.messages[0], req.user.id) : null,
    unreadCount: 0
  }))));
  res.json({ chats: decorated });
});

export const softDeleteUser = asyncHandler(async (req, res) => {
  if (req.params.userId === req.user.id) throw new AppError('You cannot delete yourself', 400, 'CANNOT_DELETE_SELF');
  const target = await prisma.user.findUnique({ where: { id: req.params.userId }, include: { privacy: true } });
  if (!target || target.isSystem) throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  const reason = cleanString(req.body.reason || 'Deleted by admin', 300);
  const io = req.app.get('io');
  await sendOfficialNoticeToUsers([target.id], 'Ваш аккаунт удалён. Причина: ' + reason + '. Можно подать апелляцию.', io).catch(() => {});
  const user = await prisma.user.update({
    where: { id: target.id },
    data: { deletedAt: target.deletedAt || new Date(), deletedReason: reason, online: false, isAdmin: false, isVerified: false },
    include: { privacy: true }
  });
  const details = accountRemovalDetails(user, 'deleted', reason);
  io?.to('user:' + user.id).emit('account:removed', details);
  io?.to('user:' + user.id).emit('user:deleted', details);
  io?.to('user:' + user.id).emit('user:updated', publicUser(user, { viewerId: user.id, revealDeleted: true }));
  io?.emit('presence:offline', { userId: user.id, lastSeen: new Date() });
  await emitAllChatsForUser(io, user.id);
  res.json({ user: adminUser(user) });
});

export const restoreUser = asyncHandler(async (req, res) => {
  const target = await prisma.user.findUnique({ where: { id: req.params.userId }, include: { privacy: true } });
  if (!target || target.isSystem) throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  const user = await prisma.user.update({ where: { id: target.id }, data: { deletedAt: null, deletedReason: null, isBanned: false, bannedAt: null, bannedReason: null }, include: { privacy: true } });
  const io = req.app.get('io');
  io?.to(`user:${user.id}`).emit('user:updated', publicUser(user, { viewerId: user.id }));
  await emitAllChatsForUser(io, user.id);
  res.json({ user: adminUser(user) });
});

export const banUser = asyncHandler(async (req, res) => {
  if (req.params.userId === req.user.id) throw new AppError('You cannot ban yourself', 400, 'CANNOT_BAN_SELF');
  const target = await prisma.user.findUnique({ where: { id: req.params.userId }, include: { privacy: true } });
  if (!target || target.isSystem) throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  const reason = cleanString(req.body.reason || 'Banned by admin', 300);
  const io = req.app.get('io');
  await sendOfficialNoticeToUsers([target.id], 'Ваш аккаунт заблокирован. Причина: ' + reason + '. Можно подать апелляцию.', io).catch(() => {});
  const user = await prisma.user.update({
    where: { id: target.id },
    data: { isBanned: true, bannedAt: target.bannedAt || new Date(), bannedReason: reason, online: false, isAdmin: false, isVerified: false },
    include: { privacy: true }
  });
  const details = accountRemovalDetails(user, 'banned', reason);
  io?.to('user:' + user.id).emit('account:removed', details);
  io?.to('user:' + user.id).emit('user:banned', details);
  io?.to('user:' + user.id).emit('user:updated', publicUser(user, { viewerId: user.id, revealDeleted: true }));
  io?.emit('presence:offline', { userId: user.id, lastSeen: new Date() });
  await emitAllChatsForUser(io, user.id);
  res.json({ user: adminUser(user) });
});

export const unbanUser = asyncHandler(async (req, res) => {
  const target = await prisma.user.findUnique({ where: { id: req.params.userId }, include: { privacy: true } });
  if (!target || target.isSystem) throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  const user = await prisma.user.update({ where: { id: target.id }, data: { isBanned: false, bannedAt: null, bannedReason: null }, include: { privacy: true } });
  const io = req.app.get('io');
  io?.to(`user:${user.id}`).emit('user:updated', publicUser(user, { viewerId: user.id }));
  await emitAllChatsForUser(io, user.id);
  res.json({ user: adminUser(user) });
});

export const softDeleteChat = asyncHandler(async (req, res) => {
  const chat = await prisma.chat.findUnique({ where: { id: req.params.chatId }, include: { members: true } });
  if (!chat) throw new AppError('Chat not found', 404, 'CHAT_NOT_FOUND');
  if (chat.isOfficial) throw new AppError('Official ArsMessage chats cannot be deleted from admin panel', 400, 'OFFICIAL_PROTECTED');
  const reason = cleanString(req.body.reason || 'Deleted by admin', 300);
  const updated = await prisma.chat.update({
    where: { id: chat.id },
    data: { isDeleted: true, deletedAt: chat.deletedAt || new Date(), deletedById: req.user.id, deletedReason: reason },
    include: chatInclude
  });

  const io = req.app.get('io');
  await emitChatUpdate(io, chat.id).catch(() => {});
  if (chat.type === 'CHANNEL') {
    const ownerIds = chat.members.filter((m) => m.role === 'OWNER').map((m) => m.userId);
    const ids = ownerIds.length ? ownerIds : chat.members.map((m) => m.userId);
    await sendOfficialNoticeToUsers(ids, `Ваш канал "${chat.title || 'без названия'}" удалён по причине: ${reason}`, io);
  }
  res.json({ chat: await decorateChat(updated, req.user.id) });
});

export const restoreChat = asyncHandler(async (req, res) => {
  const chat = await prisma.chat.findUnique({ where: { id: req.params.chatId }, include: chatInclude });
  if (!chat) throw new AppError('Chat not found', 404, 'CHAT_NOT_FOUND');
  const updated = await prisma.chat.update({ where: { id: chat.id }, data: { isDeleted: false, deletedAt: null, deletedById: null, deletedReason: null }, include: chatInclude });
  await emitChatUpdate(req.app.get('io'), chat.id).catch(() => {});
  res.json({ chat: await decorateChat(updated, req.user.id) });
});

export const sendOfficialAdminMessage = asyncHandler(async (req, res) => {
  const content = cleanString(req.body.content || '', 4000);
  if (!content) throw new AppError('Message content is required');
  const io = req.app.get('io');
  const sent = [];

  if (req.body.broadcast) {
    await ensureOfficialChatsForAllUsers();
    const chats = await prisma.chat.findMany({ where: { type: 'OFFICIAL', isOfficial: true, isDeleted: false }, include: { members: true } });
    for (const chat of chats) {
      const message = await sendSystemMessage(chat.id, content);
      sent.push(message);
      await emitMessageToChatAndMembers(io, chat.id, message, req.user.id);
      await emitChatUpdate(io, chat.id).catch(() => {});
    }
    return res.status(201).json({ count: sent.length, messages: sent.map((m) => presentMessage(m, req.user.id)) });
  }

  const chatId = req.body.chatId;
  if (!chatId) throw new AppError('chatId or broadcast=true is required');
  const chat = await prisma.chat.findUnique({ where: { id: chatId }, include: { members: true } });
  if (!chat || chat.isDeleted) throw new AppError('Chat not found', 404, 'CHAT_NOT_FOUND');
  const message = await sendSystemMessage(chat.id, content);
  await emitMessageToChatAndMembers(io, chat.id, message, req.user.id);
  await emitChatUpdate(io, chat.id).catch(() => {});
  res.status(201).json({ count: 1, messages: [presentMessage(message, req.user.id)] });
});
