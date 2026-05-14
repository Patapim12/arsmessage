import { prisma } from '../prisma/client.js';
import { AppError } from '../utils/AppError.js';
import { publicUser, presentMessage } from '../utils/presenters.js';

export const chatInclude = {
  members: {
    include: {
      user: { include: { privacy: true } }
    }
  },
  messages: {
    orderBy: { createdAt: 'desc' },
    take: 1,
    include: {
      sender: { include: { privacy: true } },
      attachments: true,
      reactions: true,
      receipts: true
    }
  }
};

export function isChatAdmin(member) {
  return Boolean(member && ['OWNER', 'ADMIN'].includes(member.role));
}

export function canManageChat(member) {
  return isChatAdmin(member) || Boolean(member?.canManageChat);
}

export function canPostToChannel(member) {
  return Boolean(member && (['OWNER', 'ADMIN'].includes(member.role) || member.canPostMessages));
}

export async function requireChatMember(chatId, userId, options = {}) {
  const member = await prisma.chatMember.findUnique({
    where: { chatId_userId: { chatId, userId } },
    include: { chat: true, user: true }
  });
  if (!member || member.leftAt || member.user?.deletedAt || member.user?.isBanned) {
    throw new AppError('You are not a member of this chat', 403, 'CHAT_FORBIDDEN');
  }
  if (member.chat?.isDeleted && !options.allowDeletedChat) {
    throw new AppError('This chat has been deleted', 403, 'CHAT_DELETED');
  }
  return member;
}

export async function getUnreadCount(chatId, userId) {
  return prisma.message.count({
    where: {
      chatId,
      senderId: { not: userId },
      deletedForEveryone: false,
      deletions: { none: { userId } },
      receipts: { none: { userId } }
    }
  });
}

function deletedChatTitle(chat) {
  if (chat.type === 'CHANNEL') return 'Deleted Channel';
  if (chat.type === 'PRIVATE') return 'Deleted Account';
  return 'Deleted Chat';
}

function fallbackTitle(chat) {
  if (chat.type === 'CHANNEL') return 'Channel';
  if (chat.type === 'OFFICIAL') return 'ArsMessage';
  if (chat.type === 'GROUP') return 'Group chat';
  return 'Private chat';
}

export async function decorateChat(chat, viewerId) {
  const currentMember = chat.members.find((m) => m.userId === viewerId);
  const otherMember = chat.type === 'PRIVATE' ? chat.members.find((m) => m.userId !== viewerId) : null;
  const otherPublic = otherMember?.user ? publicUser(otherMember.user, { viewerId }) : null;
  const title = chat.isDeleted
    ? deletedChatTitle(chat)
    : chat.type === 'PRIVATE'
      ? (otherPublic?.displayName || fallbackTitle(chat))
      : (chat.title || fallbackTitle(chat));
  const avatarUrl = chat.isDeleted ? null : (chat.type === 'PRIVATE' ? otherPublic?.avatarUrl : chat.avatarUrl);
  const avatarKind = chat.isDeleted ? 'ghost' : (chat.type === 'PRIVATE' ? (otherPublic?.avatarKind || otherPublic?.kind || null) : null);

  return {
    id: chat.id,
    type: chat.type,
    title,
    avatarUrl,
    avatarKind,
    description: chat.isDeleted ? chat.deletedReason || 'This chat was deleted.' : chat.description,
    username: chat.username,
    inviteLink: chat.inviteLink,
    isPublic: chat.isPublic,
    signMessages: chat.signMessages,
    reactionsEnabled: chat.reactionsEnabled,
    slowModeSeconds: chat.slowModeSeconds,
    isOfficial: chat.isOfficial,
    isDeleted: chat.isDeleted,
    deletedAt: chat.deletedAt,
    deletedReason: chat.deletedReason,
    createdAt: chat.createdAt,
    updatedAt: chat.updatedAt,
    currentMember,
    members: chat.members.map((m) => ({
      id: m.id,
      userId: m.userId,
      role: m.role,
      nickname: m.nickname,
      canPostMessages: m.canPostMessages,
      canEditMessages: m.canEditMessages,
      canDeleteMessages: m.canDeleteMessages,
      canInviteUsers: m.canInviteUsers,
      canPinMessages: m.canPinMessages,
      canManageChat: m.canManageChat,
      isArchived: m.isArchived,
      isPinned: m.isPinned,
      isMuted: m.isMuted,
      joinedAt: m.joinedAt,
      leftAt: m.leftAt,
      user: publicUser(m.user, { viewerId })
    })),
    lastMessage: chat.messages?.[0] ? presentMessage(chat.messages[0], viewerId) : null,
    unreadCount: await getUnreadCount(chat.id, viewerId)
  };
}

export async function fetchChatForUser(chatId, userId, options = {}) {
  await requireChatMember(chatId, userId, { allowDeletedChat: options.allowDeletedChat ?? true });
  const chat = await prisma.chat.findUnique({ where: { id: chatId }, include: chatInclude });
  if (!chat) throw new AppError('Chat not found', 404, 'CHAT_NOT_FOUND');
  return decorateChat(chat, userId);
}

export async function emitChatUpdate(io, chatId) {
  if (!io) return;
  const chat = await prisma.chat.findUnique({ where: { id: chatId }, include: chatInclude });
  if (!chat) return;
  for (const member of chat.members) {
    io.to(`user:${member.userId}`).emit('chat:updated', await decorateChat(chat, member.userId));
  }
}

export async function emitMessageToChatAndMembers(io, chatId, message, viewerId = null) {
  if (!io) return;
  const chat = await prisma.chat.findUnique({ where: { id: chatId }, include: { members: true } });
  if (!chat?.members?.length) {
    io.to(`chat:${chatId}`).emit('message:new', presentMessage(message, viewerId));
    return;
  }
  for (const member of chat.members) {
    io.to(`user:${member.userId}`).emit('message:new', presentMessage(message, member.userId));
  }
}
