import crypto from 'node:crypto';
import { prisma } from '../prisma/client.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { assertUsername, cleanString, normalizeUsername } from '../utils/sanitize.js';
import { canManageChat, chatInclude, decorateChat, emitChatUpdate, fetchChatForUser, isChatAdmin, requireChatMember } from '../services/chatService.js';
import { areContacts, canUserMessage, isBlockedEitherWay } from '../services/socialService.js';
import { ensureOfficialChatForUser } from '../services/officialService.js';

function ownerPermissions() {
  return {
    role: 'OWNER',
    canPostMessages: true,
    canEditMessages: true,
    canDeleteMessages: true,
    canInviteUsers: true,
    canPinMessages: true,
    canManageChat: true
  };
}

function adminPermissions(body = {}) {
  return {
    role: 'ADMIN',
    canPostMessages: body.canPostMessages !== undefined ? Boolean(body.canPostMessages) : true,
    canEditMessages: body.canEditMessages !== undefined ? Boolean(body.canEditMessages) : true,
    canDeleteMessages: body.canDeleteMessages !== undefined ? Boolean(body.canDeleteMessages) : true,
    canInviteUsers: body.canInviteUsers !== undefined ? Boolean(body.canInviteUsers) : true,
    canPinMessages: body.canPinMessages !== undefined ? Boolean(body.canPinMessages) : true,
    canManageChat: body.canManageChat !== undefined ? Boolean(body.canManageChat) : false
  };
}

function memberPermissions() {
  return {
    role: 'MEMBER',
    canPostMessages: false,
    canEditMessages: false,
    canDeleteMessages: false,
    canInviteUsers: false,
    canPinMessages: false,
    canManageChat: false
  };
}

function inviteLink() {
  return `ars-${crypto.randomBytes(8).toString('hex')}`;
}

function normalizeChannelUsername(value) {
  const username = normalizeUsername(value || '');
  if (!username) return null;
  if (!assertUsername(username)) throw new AppError('Channel username must be 3-32 characters and contain only letters, numbers, dots, or underscores');
  return username;
}

export const listChats = asyncHandler(async (req, res) => {
  await ensureOfficialChatForUser(req.user.id);
  const archived = String(req.query.archived || 'false') === 'true';
  const chats = await prisma.chat.findMany({
    where: { members: { some: { userId: req.user.id, isArchived: archived, leftAt: null } } },
    include: chatInclude,
    orderBy: { updatedAt: 'desc' }
  });
  const decorated = await Promise.all(chats.map((chat) => decorateChat(chat, req.user.id)));
  decorated.sort((a, b) => Number(b.currentMember?.isPinned) - Number(a.currentMember?.isPinned) || new Date(b.updatedAt) - new Date(a.updatedAt));
  res.json({ chats: decorated });
});

export const createPrivateChat = asyncHandler(async (req, res) => {
  const targetId = req.body.userId;
  if (!targetId || targetId === req.user.id) throw new AppError('Choose another user');
  const target = await prisma.user.findUnique({ where: { id: targetId }, include: { privacy: true } });
  if (!target || target.deletedAt || target.isBanned || target.isSystem) throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  if (await isBlockedEitherWay(req.user.id, targetId)) throw new AppError('You cannot message this user', 403, 'BLOCKED');
  if (!(await canUserMessage(req.user.id, target))) throw new AppError('This user only accepts messages from contacts', 403, 'PRIVACY_RESTRICTED');

  const existing = await prisma.chat.findFirst({
    where: {
      type: 'PRIVATE',
      isDeleted: false,
      AND: [
        { members: { some: { userId: req.user.id } } },
        { members: { some: { userId: targetId } } }
      ]
    },
    include: chatInclude
  });
  if (existing) return res.json({ chat: await decorateChat(existing, req.user.id) });

  const chat = await prisma.chat.create({
    data: {
      type: 'PRIVATE',
      createdById: req.user.id,
      members: { create: [{ userId: req.user.id, role: 'OWNER' }, { userId: targetId, role: 'MEMBER' }] }
    },
    include: chatInclude
  });
  res.status(201).json({ chat: await decorateChat(chat, req.user.id) });
});

export const createGroupChat = asyncHandler(async (req, res) => {
  const title = cleanString(req.body.title, 80);
  const description = cleanString(req.body.description || '', 300);
  const memberIds = [...new Set((req.body.memberIds || []).filter((id) => id && id !== req.user.id))];
  if (!title) throw new AppError('Group title is required');
  const users = memberIds.length ? await prisma.user.findMany({ where: { id: { in: memberIds }, deletedAt: null, isBanned: false, isSystem: false } }) : [];
  if (users.length !== memberIds.length) throw new AppError('One or more selected users do not exist');
  for (const id of memberIds) {
    if (await isBlockedEitherWay(req.user.id, id)) throw new AppError('A selected user has a block restriction', 403, 'BLOCKED');
  }
  const chat = await prisma.chat.create({
    data: {
      type: 'GROUP',
      title,
      description: description || null,
      createdById: req.user.id,
      members: { create: [{ userId: req.user.id, ...ownerPermissions() }, ...memberIds.map((id) => ({ userId: id, ...memberPermissions() }))] }
    },
    include: chatInclude
  });
  res.status(201).json({ chat: await decorateChat(chat, req.user.id) });
});

export const createChannelChat = asyncHandler(async (req, res) => {
  const title = cleanString(req.body.title, 80);
  const description = cleanString(req.body.description || '', 300);
  const avatarUrl = cleanString(req.body.avatarUrl || '', 500);
  const username = normalizeChannelUsername(req.body.username);
  if (!title) throw new AppError('Channel title is required');
  if (username) {
    const exists = await prisma.chat.findUnique({ where: { username } });
    if (exists) throw new AppError('Channel username is already taken', 409, 'CHANNEL_USERNAME_TAKEN');
  }
  const chat = await prisma.chat.create({
    data: {
      type: 'CHANNEL',
      title,
      description: description || null,
      avatarUrl: avatarUrl || null,
      username,
      isPublic: Boolean(req.body.isPublic || username),
      inviteLink: inviteLink(),
      signMessages: Boolean(req.body.signMessages),
      reactionsEnabled: req.body.reactionsEnabled !== undefined ? Boolean(req.body.reactionsEnabled) : true,
      slowModeSeconds: Math.max(0, Math.min(3600, Number(req.body.slowModeSeconds || 0))),
      createdById: req.user.id,
      members: { create: [{ userId: req.user.id, ...ownerPermissions() }] }
    },
    include: chatInclude
  });
  res.status(201).json({ chat: await decorateChat(chat, req.user.id) });
});

export const getOfficialChat = asyncHandler(async (req, res) => {
  const chat = await ensureOfficialChatForUser(req.user.id);
  if (!chat) throw new AppError('Official chat is unavailable', 404, 'OFFICIAL_UNAVAILABLE');
  res.json({ chat: await fetchChatForUser(chat.id, req.user.id) });
});

export const getChat = asyncHandler(async (req, res) => {
  res.json({ chat: await fetchChatForUser(req.params.chatId, req.user.id, { allowDeletedChat: true }) });
});

export const updateChat = asyncHandler(async (req, res) => {
  const member = await requireChatMember(req.params.chatId, req.user.id);
  const chat = await prisma.chat.findUnique({ where: { id: req.params.chatId } });
  if (!chat) throw new AppError('Chat not found', 404, 'CHAT_NOT_FOUND');

  const memberData = {};
  for (const key of ['isArchived', 'isPinned', 'isMuted']) {
    const bodyKey = key.replace(/^is/, '').toLowerCase();
    if (req.body[key] !== undefined) memberData[key] = Boolean(req.body[key]);
    if (req.body[bodyKey] !== undefined) memberData[key] = Boolean(req.body[bodyKey]);
  }
  if (Object.keys(memberData).length) {
    await prisma.chatMember.update({ where: { id: member.id }, data: memberData });
  }

  const chatData = {};
  const canEditChat = ['GROUP', 'CHANNEL'].includes(chat.type) && canManageChat(member);
  if (['GROUP', 'CHANNEL'].includes(chat.type) && !canEditChat && (req.body.title !== undefined || req.body.avatarUrl !== undefined || req.body.description !== undefined)) {
    throw new AppError('Only admins can edit this chat', 403, 'NOT_ADMIN');
  }
  if (canEditChat && req.body.title !== undefined) chatData.title = cleanString(req.body.title, 80);
  if (canEditChat && req.body.avatarUrl !== undefined) chatData.avatarUrl = cleanString(req.body.avatarUrl, 500) || null;
  if (canEditChat && req.body.description !== undefined) chatData.description = cleanString(req.body.description, 300) || null;
  if (Object.keys(chatData).length) await prisma.chat.update({ where: { id: chat.id }, data: chatData });

  res.json({ chat: await fetchChatForUser(chat.id, req.user.id) });
});

export const updateChannelSettings = asyncHandler(async (req, res) => {
  const member = await requireChatMember(req.params.chatId, req.user.id);
  const chat = await prisma.chat.findUnique({ where: { id: req.params.chatId } });
  if (!chat || chat.type !== 'CHANNEL') throw new AppError('Channel not found', 404, 'CHANNEL_NOT_FOUND');
  if (!canManageChat(member)) throw new AppError('Only channel owner/admins can edit channel settings', 403, 'NOT_ADMIN');

  const data = {};
  if (req.body.title !== undefined) data.title = cleanString(req.body.title, 80);
  if (req.body.description !== undefined) data.description = cleanString(req.body.description, 500) || null;
  if (req.body.avatarUrl !== undefined) data.avatarUrl = cleanString(req.body.avatarUrl, 500) || null;
  if (req.body.username !== undefined) {
    const username = normalizeChannelUsername(req.body.username);
    if (username) {
      const exists = await prisma.chat.findFirst({ where: { username, id: { not: chat.id } } });
      if (exists) throw new AppError('Channel username is already taken', 409, 'CHANNEL_USERNAME_TAKEN');
    }
    data.username = username;
  }
  if (req.body.isPublic !== undefined) data.isPublic = Boolean(req.body.isPublic);
  if (req.body.signMessages !== undefined) data.signMessages = Boolean(req.body.signMessages);
  if (req.body.reactionsEnabled !== undefined) data.reactionsEnabled = Boolean(req.body.reactionsEnabled);
  if (req.body.slowModeSeconds !== undefined) data.slowModeSeconds = Math.max(0, Math.min(3600, Number(req.body.slowModeSeconds || 0)));
  if (req.body.rotateInviteLink) data.inviteLink = inviteLink();

  await prisma.chat.update({ where: { id: chat.id }, data });
  res.json({ chat: await fetchChatForUser(chat.id, req.user.id) });
});

export const addChatMembers = asyncHandler(async (req, res) => {
  const member = await requireChatMember(req.params.chatId, req.user.id);
  const chat = await prisma.chat.findUnique({ where: { id: req.params.chatId }, include: { members: true } });
  if (!chat || !['GROUP', 'CHANNEL'].includes(chat.type)) throw new AppError('Only groups and channels can have members added');
  if (chat.isDeleted) throw new AppError('This chat has been deleted', 403, 'CHAT_DELETED');
  if (!isChatAdmin(member) && !member.canInviteUsers) throw new AppError('Only admins can add members', 403, 'NOT_ADMIN');

  const memberIds = [...new Set((req.body.memberIds || []).filter((id) => id && id !== req.user.id))];
  if (!memberIds.length) return res.json({ chat: await fetchChatForUser(chat.id, req.user.id), addedCount: 0 });

  const users = await prisma.user.findMany({
    where: { id: { in: memberIds }, deletedAt: null, isBanned: false, isSystem: false },
    include: { privacy: true }
  });
  if (users.length !== memberIds.length) throw new AppError('One or more selected users do not exist');

  const activeMemberIds = new Set(chat.members.filter((m) => !m.leftAt).map((m) => m.userId));
  const usersToAdd = users.filter((u) => !activeMemberIds.has(u.id));

  for (const invited of usersToAdd) {
    if (await isBlockedEitherWay(req.user.id, invited.id)) throw new AppError(`${invited.displayName} cannot be invited because of a block restriction`, 403, 'BLOCKED');
    const permission = invited.privacy?.invitePermission || 'EVERYONE';
    if (permission === 'NOBODY') throw new AppError(`${invited.displayName} does not accept invitations`, 403, 'PRIVACY_RESTRICTED');
    if (permission === 'CONTACTS' && !(await areContacts(invited.id, req.user.id))) {
      throw new AppError(`${invited.displayName} accepts invitations only from contacts`, 403, 'PRIVACY_RESTRICTED');
    }
  }

  for (const invited of usersToAdd) {
    await prisma.chatMember.upsert({
      where: { chatId_userId: { chatId: chat.id, userId: invited.id } },
      create: { chatId: chat.id, userId: invited.id, ...memberPermissions() },
      update: { leftAt: null }
    });
  }

  const updatedChat = await fetchChatForUser(chat.id, req.user.id);
  await emitChatUpdate(req.app.get('io'), chat.id).catch(() => {});
  res.json({ chat: updatedChat, addedCount: usersToAdd.length });
});

export const removeChatMember = asyncHandler(async (req, res) => {
  const member = await requireChatMember(req.params.chatId, req.user.id);
  const chat = await prisma.chat.findUnique({ where: { id: req.params.chatId } });
  if (!chat || !['GROUP', 'CHANNEL'].includes(chat.type)) throw new AppError('Only group/channel members can be removed');
  if (req.params.userId !== req.user.id && !isChatAdmin(member) && !member.canInviteUsers) throw new AppError('Only admins can remove members', 403, 'NOT_ADMIN');
  const target = await prisma.chatMember.findUnique({ where: { chatId_userId: { chatId: chat.id, userId: req.params.userId } } });
  if (target?.role === 'OWNER' && member.role !== 'OWNER') throw new AppError('Only owner can remove another owner', 403, 'OWNER_REQUIRED');
  await prisma.chatMember.deleteMany({ where: { chatId: chat.id, userId: req.params.userId } });
  const updatedChat = await fetchChatForUser(chat.id, req.user.id);
  await emitChatUpdate(req.app.get('io'), chat.id).catch(() => {});
  res.json({ chat: updatedChat });
});

export const addChannelAdmin = asyncHandler(async (req, res) => {
  const member = await requireChatMember(req.params.chatId, req.user.id);
  const chat = await prisma.chat.findUnique({ where: { id: req.params.chatId } });
  if (!chat || chat.type !== 'CHANNEL') throw new AppError('Channel not found', 404, 'CHANNEL_NOT_FOUND');
  if (!canManageChat(member)) throw new AppError('Only channel owner/admins can manage admins', 403, 'NOT_ADMIN');

  const userId = req.body.userId;
  if (!userId || userId === req.user.id) throw new AppError('Choose another user');
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.deletedAt || user.isBanned || user.isSystem) throw new AppError('User not found', 404, 'USER_NOT_FOUND');

  await prisma.chatMember.upsert({
    where: { chatId_userId: { chatId: chat.id, userId } },
    create: { chatId: chat.id, userId, ...adminPermissions(req.body) },
    update: { ...adminPermissions(req.body), leftAt: null }
  });
  res.json({ chat: await fetchChatForUser(chat.id, req.user.id) });
});

export const removeChannelAdmin = asyncHandler(async (req, res) => {
  const member = await requireChatMember(req.params.chatId, req.user.id);
  const chat = await prisma.chat.findUnique({ where: { id: req.params.chatId } });
  if (!chat || chat.type !== 'CHANNEL') throw new AppError('Channel not found', 404, 'CHANNEL_NOT_FOUND');
  if (!canManageChat(member)) throw new AppError('Only channel owner/admins can manage admins', 403, 'NOT_ADMIN');
  const target = await prisma.chatMember.findUnique({ where: { chatId_userId: { chatId: chat.id, userId: req.params.userId } } });
  if (!target || target.role !== 'ADMIN') throw new AppError('This user is not a channel admin');
  await prisma.chatMember.update({ where: { id: target.id }, data: { ...memberPermissions(), leftAt: null } });
  res.json({ chat: await fetchChatForUser(chat.id, req.user.id) });
});
