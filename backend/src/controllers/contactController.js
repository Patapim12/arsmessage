import { prisma } from '../prisma/client.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { publicUser } from '../utils/presenters.js';

export const listContacts = asyncHandler(async (req, res) => {
  const contacts = await prisma.contact.findMany({
    where: { ownerId: req.user.id },
    include: { contact: { include: { privacy: true } } },
    orderBy: { createdAt: 'desc' }
  });
  res.json({ contacts: contacts.map((c) => ({ id: c.id, createdAt: c.createdAt, user: publicUser(c.contact, { viewerId: req.user.id, isContact: true }) })) });
});

export const addContact = asyncHandler(async (req, res) => {
  if (req.params.userId === req.user.id) throw new AppError('You cannot add yourself');
  const target = await prisma.user.findUnique({ where: { id: req.params.userId } });
  if (!target || target.deletedAt || target.isBanned || target.isSystem) throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  const contact = await prisma.contact.upsert({
    where: { ownerId_contactId: { ownerId: req.user.id, contactId: req.params.userId } },
    create: { ownerId: req.user.id, contactId: req.params.userId },
    update: {}
  });
  res.status(201).json({ contact });
});

export const removeContact = asyncHandler(async (req, res) => {
  await prisma.contact.deleteMany({ where: { ownerId: req.user.id, contactId: req.params.userId } });
  res.json({ message: 'Contact removed' });
});
