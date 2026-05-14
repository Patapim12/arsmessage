import { prisma } from '../prisma/client.js';
import { verifyToken } from '../utils/jwt.js';
import { presentMessage, publicUser } from '../utils/presenters.js';
import { createMessage, getMessageForUser, markMessageRead, addReaction, removeReaction, messageInclude } from '../services/messageService.js';
import { emitChatUpdate, emitMessageToChatAndMembers, requireChatMember } from '../services/chatService.js';
import { cleanString } from '../utils/sanitize.js';

const onlineSockets = new Map();

function addUserSocket(userId, socketId) {
  const set = onlineSockets.get(userId) || new Set();
  set.add(socketId);
  onlineSockets.set(userId, set);
}

function removeUserSocket(userId, socketId) {
  const set = onlineSockets.get(userId);
  if (!set) return false;
  set.delete(socketId);
  if (set.size === 0) {
    onlineSockets.delete(userId);
    return true;
  }
  return false;
}

async function socketAuth(socket, next) {
  try {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) throw new Error('Missing token');
    const payload = verifyToken(token);
    const user = await prisma.user.findUnique({ where: { id: payload.sub }, include: { privacy: true } });
    if (!user || user.deletedAt || user.isBanned) throw new Error('User not found');
    socket.user = user;
    next();
  } catch {
    next(new Error('Socket authentication failed'));
  }
}

export function configureSockets(io) {
  io.use(socketAuth);

  io.on('connection', async (socket) => {
    const userId = socket.user.id;
    socket.join(`user:${userId}`);
    addUserSocket(userId, socket.id);
    await prisma.user.update({ where: { id: userId }, data: { online: true } });
    io.emit('presence:online', { userId });

    socket.on('auth:join', () => socket.join(`user:${userId}`));

    socket.on('chat:join', async ({ chatId }, ack) => {
      try {
        await requireChatMember(chatId, userId, { allowDeletedChat: true });
        socket.join(`chat:${chatId}`);
        ack?.({ ok: true });
      } catch (error) {
        ack?.({ ok: false, message: error.message });
        socket.emit('error', { message: error.message });
      }
    });

    socket.on('chat:leave', ({ chatId }) => socket.leave(`chat:${chatId}`));

    socket.on('message:send', async (payload, ack) => {
      try {
        const message = await createMessage({
          chatId: payload.chatId,
          senderId: userId,
          type: String(payload.type || payload.attachments?.[0]?.type || 'TEXT').toUpperCase(),
          content: payload.content || '',
          attachments: payload.attachments || [],
          replyToId: payload.replyToId || null,
          forwardedFromId: payload.forwardedFromId || null
        });
        const presented = presentMessage(message, userId);
        await emitMessageToChatAndMembers(io, message.chatId, message, userId);
        if (message._sideEffects?.systemMessages?.length) {
          for (const systemMessage of message._sideEffects.systemMessages) {
            await emitMessageToChatAndMembers(io, systemMessage.chatId, systemMessage, userId);
          }
        }
        if (message._sideEffects?.user) {
          socket.user = message._sideEffects.user;
          io.to(`user:${userId}`).emit('user:updated', publicUser(message._sideEffects.user, { viewerId: userId }));
        }
        await emitChatUpdate(io, message.chatId);
        ack?.({ ok: true, message: presented, systemMessages: (message._sideEffects?.systemMessages || []).map((m) => presentMessage(m, userId)) });
      } catch (error) {
        ack?.({ ok: false, message: error.message });
        socket.emit('error', { message: error.message });
      }
    });

    socket.on('message:edit', async ({ messageId, content }, ack) => {
      try {
        const message = await getMessageForUser(messageId, userId);
        if (message.senderId !== userId) throw new Error('You can edit only your messages');
        const updated = await prisma.message.update({ where: { id: messageId }, data: { content: cleanString(content, 4000), isEdited: true }, include: messageInclude });
        io.to(`chat:${updated.chatId}`).emit('message:updated', presentMessage(updated, userId));
        await emitChatUpdate(io, updated.chatId);
        ack?.({ ok: true });
      } catch (error) { ack?.({ ok: false, message: error.message }); socket.emit('error', { message: error.message }); }
    });

    socket.on('message:delete', async ({ messageId, scope = 'me' }, ack) => {
      try {
        const message = await getMessageForUser(messageId, userId);
        if (scope === 'everyone') {
          if (message.senderId !== userId) throw new Error('You can delete for everyone only your messages');
          const updated = await prisma.message.update({ where: { id: messageId }, data: { deletedForEveryone: true }, include: messageInclude });
          io.to(`chat:${updated.chatId}`).emit('message:deleted', { messageId, scope, message: presentMessage(updated, userId) });
          await emitChatUpdate(io, updated.chatId);
        } else {
          await prisma.messageDeletion.upsert({ where: { messageId_userId: { messageId, userId } }, create: { messageId, userId }, update: { deletedAt: new Date() } });
          socket.emit('message:deleted', { messageId, scope: 'me' });
        }
        ack?.({ ok: true });
      } catch (error) { ack?.({ ok: false, message: error.message }); socket.emit('error', { message: error.message }); }
    });

    socket.on('message:read', async ({ messageId }, ack) => {
      try {
        const message = await markMessageRead(messageId, userId);
        io.to(`chat:${message.chatId}`).emit('message:read', { messageId, userId, readAt: new Date() });
        await emitChatUpdate(io, message.chatId);
        ack?.({ ok: true });
      } catch (error) { ack?.({ ok: false, message: error.message }); }
    });

    socket.on('typing:start', async ({ chatId }) => {
      try {
        await requireChatMember(chatId, userId);
        const user = await prisma.user.findUnique({ where: { id: userId }, include: { privacy: true } });
        if (user?.privacy?.typingIndicators === false) return;
        socket.to(`chat:${chatId}`).emit('typing:update', { chatId, userId, displayName: socket.user.displayName, typing: true });
      } catch {}
    });

    socket.on('typing:stop', async ({ chatId }) => {
      socket.to(`chat:${chatId}`).emit('typing:update', { chatId, userId, displayName: socket.user.displayName, typing: false });
    });

    socket.on('reaction:add', async ({ messageId, reaction }, ack) => {
      try {
        const message = await getMessageForUser(messageId, userId);
        const reactions = await addReaction(messageId, userId, reaction);
        io.to(`chat:${message.chatId}`).emit('reaction:updated', { messageId, reactions });
        ack?.({ ok: true });
      } catch (error) { ack?.({ ok: false, message: error.message }); socket.emit('error', { message: error.message }); }
    });

    socket.on('reaction:remove', async ({ messageId, reaction }, ack) => {
      try {
        const message = await getMessageForUser(messageId, userId);
        const reactions = await removeReaction(messageId, userId, reaction);
        io.to(`chat:${message.chatId}`).emit('reaction:updated', { messageId, reactions });
        ack?.({ ok: true });
      } catch (error) { ack?.({ ok: false, message: error.message }); }
    });

    socket.on('presence:update', async ({ online }) => {
      await prisma.user.update({ where: { id: userId }, data: { online: Boolean(online), lastSeen: online ? undefined : new Date() } });
      io.emit(online ? 'presence:online' : 'presence:offline', { userId, lastSeen: online ? null : new Date() });
    });

    socket.on('disconnect', async () => {
      const becameOffline = removeUserSocket(userId, socket.id);
      if (becameOffline) {
        const lastSeen = new Date();
        await prisma.user.update({ where: { id: userId }, data: { online: false, lastSeen } });
        io.emit('presence:offline', { userId, lastSeen });
      }
    });
  });
}
