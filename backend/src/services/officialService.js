import bcrypt from 'bcryptjs';
import { prisma } from '../prisma/client.js';
import { presentMessage } from '../utils/presenters.js';

export const officialMessageInclude = {
  sender: { include: { privacy: true } },
  attachments: true,
  reactions: true,
  receipts: true,
  replyTo: { include: { sender: { include: { privacy: true } } } },
  forwardedFrom: { include: { sender: { include: { privacy: true } } } }
};

export async function getArsSystemUser() {
  const existing = await prisma.user.findUnique({ where: { username: 'arsmessage' }, include: { privacy: true } });
  if (existing) {
    if (!existing.isSystem || !existing.isVerified) {
      return prisma.user.update({ where: { id: existing.id }, data: { isSystem: true, isVerified: true, isAdmin: true, deletedAt: null }, include: { privacy: true } });
    }
    return existing;
  }
  const passwordHash = await bcrypt.hash(`ars-system-${Date.now()}-${Math.random()}`, 12);
  return prisma.user.create({
    data: {
      username: 'arsmessage',
      displayName: 'ArsMessage',
      email: 'system@arsmessage.local',
      passwordHash,
      bio: 'Официальный служебный аккаунт ArsMessage.',
      statusText: 'Official service account',
      isSystem: true,
      isVerified: true,
      isAdmin: true,
      privacy: { create: {} }
    },
    include: { privacy: true }
  });
}

async function ensureWelcomeMessage(chatId) {
  const count = await prisma.message.count({ where: { chatId } });
  if (count > 0) return null;
  return sendSystemMessage(chatId, 'Это официальный чат ArsMessage. Сюда приходят коды и служебные уведомления. Напишите /code, чтобы получить код для обычной галочки, или отправьте JWT_SECRET из .env, чтобы включить админку и жёлтую галочку.');
}

export async function ensureOfficialChatForUser(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.deletedAt || user.isBanned || user.isSystem) return null;
  const system = await getArsSystemUser();
  let chat = await prisma.chat.findFirst({
    where: {
      type: 'OFFICIAL',
      isOfficial: true,
      isDeleted: false,
      members: { some: { userId } }
    }
  });
  if (!chat) {
    chat = await prisma.chat.create({
      data: {
        type: 'OFFICIAL',
        title: 'ArsMessage',
        description: 'Коды, проверка профиля и системные уведомления.',
        avatarUrl: null,
        isOfficial: true,
        createdById: system.id,
        members: { create: [{ userId: system.id, role: 'OWNER' }, { userId, role: 'MEMBER' }] }
      }
    });
  } else {
    await prisma.chatMember.upsert({
      where: { chatId_userId: { chatId: chat.id, userId: system.id } },
      create: { chatId: chat.id, userId: system.id, role: 'OWNER' },
      update: { role: 'OWNER', leftAt: null }
    });
  }
  await ensureWelcomeMessage(chat.id);
  return chat;
}

export async function ensureOfficialChatsForAllUsers() {
  const users = await prisma.user.findMany({ where: { isSystem: false, deletedAt: null, isBanned: false }, select: { id: true } });
  for (const user of users) await ensureOfficialChatForUser(user.id);
}

export async function sendSystemMessage(chatId, content, extra = {}) {
  const system = await getArsSystemUser();
  return prisma.message.create({
    data: {
      chatId,
      senderId: system.id,
      type: extra.type || 'SYSTEM',
      content: String(content || '').slice(0, 4000),
      status: 'DELIVERED',
      sentAsSystem: true,
      attachments: extra.attachments?.length ? {
        create: extra.attachments.map((a) => ({
          type: a.type || 'DOCUMENT',
          url: a.url,
          originalName: a.originalName || 'attachment',
          mimeType: a.mimeType || 'application/octet-stream',
          size: Number(a.size || 0),
          duration: a.duration == null ? null : Number(a.duration),
          width: a.width == null ? null : Number(a.width),
          height: a.height == null ? null : Number(a.height),
          waveform: a.waveform || null
        }))
      } : undefined
    },
    include: officialMessageInclude
  });
}

export async function sendOfficialNoticeToUser(userId, content, io = null) {
  const chat = await ensureOfficialChatForUser(userId);
  if (!chat) return null;
  const message = await sendSystemMessage(chat.id, content);
  if (io) {
    io.to(`chat:${chat.id}`).to(`user:${userId}`).emit('message:new', presentMessage(message, userId));
  }
  return { chat, message };
}

export async function sendOfficialNoticeToUsers(userIds, contentFactory, io = null) {
  const result = [];
  for (const userId of [...new Set(userIds.filter(Boolean))]) {
    const content = typeof contentFactory === 'function' ? contentFactory(userId) : contentFactory;
    const item = await sendOfficialNoticeToUser(userId, content, io);
    if (item) result.push(item);
  }
  return result;
}

function sixDigitCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export async function createVerificationCode(userId, chatId) {
  const code = sixDigitCode();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  await prisma.serviceCode.create({ data: { userId, code, purpose: 'VERIFY', expiresAt } });
  const message = await sendSystemMessage(chatId, `Ваш код ArsMessage: ${code}. Он действует 10 минут. Отправьте этот код сюда, чтобы получить обычную синюю галочку.`);
  return { code, systemMessage: message };
}

export async function verifyProfileCode(userId, chatId, code) {
  const record = await prisma.serviceCode.findFirst({
    where: { userId, code, purpose: 'VERIFY', usedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' }
  });
  if (!record) {
    return { ok: false, systemMessage: await sendSystemMessage(chatId, 'Код не найден или уже истёк. Напишите /code, чтобы получить новый код.') };
  }
  await prisma.serviceCode.update({ where: { id: record.id }, data: { usedAt: new Date() } });
  const user = await prisma.user.update({ where: { id: userId }, data: { isVerified: true }, include: { privacy: true } });
  const systemMessage = await sendSystemMessage(chatId, 'Готово: обычная галочка профиля включена.');
  return { ok: true, user, systemMessage };
}

export async function handleOfficialCommand({ chatId, userId, content, messageId }) {
  const text = String(content || '').trim();
  if (!text) return null;
  const chat = await prisma.chat.findFirst({
    where: { id: chatId, isOfficial: true, type: 'OFFICIAL', isDeleted: false, members: { some: { userId } } }
  });
  if (!chat) return null;

  const sideEffects = { systemMessages: [] };
  const secret = String(process.env.JWT_SECRET || '').trim();
  const adminCommand = text.toLowerCase().startsWith('/admin ') ? text.slice(7).trim() : text;

  if (secret && adminCommand === secret) {
    if (messageId) {
      sideEffects.originalMessage = await prisma.message.update({
        where: { id: messageId },
        data: { content: '[admin secret hidden]', isEdited: true },
        include: officialMessageInclude
      });
    }
    sideEffects.user = await prisma.user.update({ where: { id: userId }, data: { isAdmin: true, isVerified: true }, include: { privacy: true } });
    sideEffects.systemMessages.push(await sendSystemMessage(chatId, 'Админка включена. У профиля теперь жёлтая админ-галочка. Панель доступна по /admin.'));
    return sideEffects;
  }

  if (['/code', '/код', 'code', 'код'].includes(text.toLowerCase())) {
    const result = await createVerificationCode(userId, chatId);
    sideEffects.systemMessages.push(result.systemMessage);
    return sideEffects;
  }

  const codeMatch = text.match(/^\/?verify\s+(\d{6})$/i) || text.match(/^(\d{6})$/);
  if (codeMatch) {
    const result = await verifyProfileCode(userId, chatId, codeMatch[1]);
    sideEffects.systemMessages.push(result.systemMessage);
    if (result.user) sideEffects.user = result.user;
    return sideEffects;
  }

  if (text.startsWith('/')) {
    sideEffects.systemMessages.push(await sendSystemMessage(chatId, 'Команды официального чата: /code — получить код галочки; /verify 123456 — подтвердить код; /admin JWT_SECRET — включить админку.'));
    return sideEffects;
  }

  return null;
}
