import { prisma } from '../prisma/client.js';
import { AppError } from '../utils/AppError.js';
import { presentMessage } from '../utils/presenters.js';
import { canPostToChannel, requireChatMember } from './chatService.js';
import { canUserMessage, isBlockedEitherWay } from './socialService.js';
import { handleOfficialCommand } from './officialService.js';

const messageInclude = {
  sender: { include: { privacy: true } },
  attachments: true,
  reactions: true,
  receipts: true,
  replyTo: { include: { sender: { include: { privacy: true } } } },
  forwardedFrom: { include: { sender: { include: { privacy: true } } } }
};

function attachmentTypeForMessage(type) {
  if (['IMAGE', 'VIDEO', 'AUDIO', 'VOICE', 'VIDEO_NOTE', 'DOCUMENT'].includes(type)) return type;
  return 'DOCUMENT';
}

export async function ensureCanSend(chatId, senderId) {
  const member = await requireChatMember(chatId, senderId);
  const chat = await prisma.chat.findUnique({
    where: { id: chatId },
    include: { members: { include: { user: { include: { privacy: true } } } } }
  });
  if (!chat || chat.isDeleted) throw new AppError('Chat not found', 404, 'CHAT_NOT_FOUND');
  if (chat.type === 'CHANNEL' && !canPostToChannel(member)) {
    throw new AppError('Only channel admins can send messages', 403, 'CHANNEL_READ_ONLY');
  }
  for (const m of chat.members.filter((item) => !item.leftAt)) {
    if (m.userId === senderId) continue;
    if (await isBlockedEitherWay(senderId, m.userId)) throw new AppError('You cannot message this user', 403, 'BLOCKED');
    if (chat.type === 'PRIVATE' && !(await canUserMessage(senderId, m.user))) {
      throw new AppError('This user only accepts messages from contacts', 403, 'PRIVACY_RESTRICTED');
    }
  }
  return member;
}

export async function createMessage({ chatId, senderId, type = 'TEXT', content = '', attachments = [], replyToId = null, forwardedFromId = null }) {
  await ensureCanSend(chatId, senderId);
  const onlineRecipients = await prisma.chatMember.count({ where: { chatId, userId: { not: senderId }, user: { online: true } } });
  const data = {
    chatId,
    senderId,
    type,
    content: content?.toString().trim().slice(0, 4000) || null,
    replyToId: replyToId || null,
    forwardedFromId: forwardedFromId || null,
    status: onlineRecipients > 0 ? 'DELIVERED' : 'SENT'
  };
  if (!data.content && !attachments.length && type === 'TEXT') throw new AppError('Cannot send an empty message', 400, 'EMPTY_MESSAGE');
  const message = await prisma.message.create({
    data: {
      ...data,
      attachments: {
        create: (attachments || []).map((a) => ({
          type: a.type || attachmentTypeForMessage(type),
          url: a.url,
          originalName: a.originalName || 'attachment',
          mimeType: a.mimeType || 'application/octet-stream',
          size: Number(a.size || 0),
          duration: a.duration == null ? null : Number(a.duration),
          width: a.width == null ? null : Number(a.width),
          height: a.height == null ? null : Number(a.height),
          waveform: a.waveform || null
        }))
      }
    },
    include: messageInclude
  });
  const sideEffects = await handleOfficialCommand({ chatId, userId: senderId, content: data.content || '', messageId: message.id });
  const finalMessage = sideEffects?.originalMessage || await prisma.message.findUnique({ where: { id: message.id }, include: messageInclude });
  await prisma.chat.update({ where: { id: chatId }, data: { updatedAt: new Date() } });
  if (sideEffects) finalMessage._sideEffects = sideEffects;
  return finalMessage;
}

export async function getMessageForUser(messageId, userId) {
  const message = await prisma.message.findUnique({ where: { id: messageId }, include: { ...messageInclude, chat: true } });
  if (!message) throw new AppError('Message not found', 404, 'MESSAGE_NOT_FOUND');
  await requireChatMember(message.chatId, userId, { allowDeletedChat: true });
  const deletion = await prisma.messageDeletion.findUnique({ where: { messageId_userId: { messageId, userId } } });
  if (deletion) throw new AppError('Message not found', 404, 'MESSAGE_DELETED');
  return message;
}

export async function listMessages(chatId, userId, search = '') {
  await requireChatMember(chatId, userId, { allowDeletedChat: true });
  const where = {
    chatId,
    deletions: { none: { userId } }
  };
  if (search) where.content = { contains: search };
  const messages = await prisma.message.findMany({
    where,
    include: messageInclude,
    orderBy: { createdAt: 'asc' },
    take: 100
  });
  return messages.map((m) => presentMessage(m, userId));
}

export async function markMessageRead(messageId, userId) {
  const message = await getMessageForUser(messageId, userId);
  if (message.senderId === userId) return message;
  const reader = await prisma.user.findUnique({ where: { id: userId }, include: { privacy: true } });
  if (reader?.privacy?.readReceipts !== false) {
    await prisma.readReceipt.upsert({
      where: { messageId_userId: { messageId, userId } },
      create: { messageId, userId },
      update: { readAt: new Date() }
    });
  }
  await prisma.chatMember.update({
    where: { chatId_userId: { chatId: message.chatId, userId } },
    data: { lastReadMessageId: messageId }
  });
  const otherMemberCount = await prisma.chatMember.count({ where: { chatId: message.chatId, userId: { not: message.senderId } } });
  const receiptCount = await prisma.readReceipt.count({ where: { messageId } });
  if (otherMemberCount > 0 && receiptCount >= otherMemberCount) {
    await prisma.message.update({ where: { id: messageId }, data: { status: 'READ' } });
  }
  return prisma.message.findUnique({ where: { id: messageId }, include: messageInclude });
}

export async function addReaction(messageId, userId, reaction) {
  const clean = String(reaction || '').slice(0, 16);
  if (!clean) throw new AppError('Reaction is required', 400, 'REACTION_REQUIRED');
  await getMessageForUser(messageId, userId);
  await prisma.messageReaction.upsert({
    where: { messageId_userId_reaction: { messageId, userId, reaction: clean } },
    create: { messageId, userId, reaction: clean },
    update: {}
  });
  return prisma.messageReaction.findMany({ where: { messageId }, orderBy: { createdAt: 'asc' } });
}

export async function removeReaction(messageId, userId, reaction) {
  await getMessageForUser(messageId, userId);
  await prisma.messageReaction.deleteMany({ where: { messageId, userId, reaction } });
  return prisma.messageReaction.findMany({ where: { messageId }, orderBy: { createdAt: 'asc' } });
}

export { messageInclude };
