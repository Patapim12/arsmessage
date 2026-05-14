import { prisma } from '../prisma/client.js';

export async function areContacts(ownerId, contactId) {
  if (!ownerId || !contactId || ownerId === contactId) return ownerId === contactId;
  const contact = await prisma.contact.findUnique({ where: { ownerId_contactId: { ownerId, contactId } } });
  return Boolean(contact);
}

export async function isBlockedEitherWay(userA, userB) {
  if (!userA || !userB) return false;
  const count = await prisma.blockedUser.count({
    where: {
      OR: [
        { ownerId: userA, blockedId: userB },
        { ownerId: userB, blockedId: userA }
      ]
    }
  });
  return count > 0;
}

export async function canUserMessage(senderId, recipient) {
  if (senderId === recipient.id) return true;
  if (await isBlockedEitherWay(senderId, recipient.id)) return false;
  const permission = recipient.privacy?.messagePermission || 'EVERYONE';
  if (permission === 'CONTACTS') return areContacts(recipient.id, senderId);
  return permission !== 'NOBODY';
}
