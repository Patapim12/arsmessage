import { prisma } from '../prisma/client.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { cleanString } from '../utils/sanitize.js';
import { presentMessage, publicUser } from '../utils/presenters.js';
import { createMessage, getMessageForUser, listMessages, markMessageRead, addReaction as addReactionService, removeReaction as removeReactionService, messageInclude } from '../services/messageService.js';
import { requireChatMember } from '../services/chatService.js';

function inferType(body) {
  if (body.type) return String(body.type).toUpperCase();
  const first = body.attachments?.[0];
  return first?.type || 'TEXT';
}

export const getMessages = asyncHandler(async (req, res) => {
  const messages = await listMessages(req.params.chatId, req.user.id, cleanString(req.query.search || '', 80));
  res.json({ messages });
});

export const sendMessage = asyncHandler(async (req, res) => {
  const message = await createMessage({
    chatId: req.params.chatId,
    senderId: req.user.id,
    type: inferType(req.body),
    content: req.body.content || '',
    attachments: req.body.attachments || [],
    replyToId: req.body.replyToId || null,
    forwardedFromId: req.body.forwardedFromId || null
  });
  res.status(201).json({
    message: presentMessage(message, req.user.id),
    systemMessages: (message._sideEffects?.systemMessages || []).map((m) => presentMessage(m, req.user.id)),
    user: message._sideEffects?.user ? publicUser(message._sideEffects.user, { viewerId: req.user.id }) : undefined
  });
});

export const editMessage = asyncHandler(async (req, res) => {
  const message = await getMessageForUser(req.params.messageId, req.user.id);
  if (message.senderId !== req.user.id) throw new AppError('You can edit only your messages', 403, 'NOT_SENDER');
  if (message.deletedForEveryone) throw new AppError('Cannot edit a deleted message');
  const updated = await prisma.message.update({
    where: { id: message.id },
    data: { content: cleanString(req.body.content || '', 4000), isEdited: true },
    include: messageInclude
  });
  res.json({ message: presentMessage(updated, req.user.id) });
});

export const deleteMessage = asyncHandler(async (req, res) => {
  const message = await getMessageForUser(req.params.messageId, req.user.id);
  const scope = req.body.scope || req.query.scope || 'me';
  if (scope === 'everyone') {
    if (message.senderId !== req.user.id) throw new AppError('You can delete for everyone only your messages', 403, 'NOT_SENDER');
    const updated = await prisma.message.update({ where: { id: message.id }, data: { deletedForEveryone: true }, include: messageInclude });
    return res.json({ scope, message: presentMessage(updated, req.user.id) });
  }
  await prisma.messageDeletion.upsert({
    where: { messageId_userId: { messageId: message.id, userId: req.user.id } },
    create: { messageId: message.id, userId: req.user.id },
    update: { deletedAt: new Date() }
  });
  res.json({ scope: 'me', messageId: message.id });
});

export const markRead = asyncHandler(async (req, res) => {
  const message = await markMessageRead(req.params.messageId, req.user.id);
  res.json({ message: presentMessage(message, req.user.id) });
});

export const addReaction = asyncHandler(async (req, res) => {
  const reactions = await addReactionService(req.params.messageId, req.user.id, req.body.reaction);
  res.status(201).json({ reactions });
});

export const removeReaction = asyncHandler(async (req, res) => {
  const reactions = await removeReactionService(req.params.messageId, req.user.id, req.params.reaction);
  res.json({ reactions });
});

export const pinMessage = asyncHandler(async (req, res) => {
  const message = await getMessageForUser(req.params.messageId, req.user.id);
  await requireChatMember(message.chatId, req.user.id);
  const updated = await prisma.message.update({ where: { id: message.id }, data: { pinned: Boolean(req.body.pinned) }, include: messageInclude });
  res.json({ message: presentMessage(updated, req.user.id) });
});
