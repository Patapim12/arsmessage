function canSee(visibility, isSelf, isContact) {
  if (isSelf) return true;
  if (visibility === 'EVERYONE') return true;
  if (visibility === 'CONTACTS') return Boolean(isContact);
  return false;
}

function deletedAccount(user, reason = 'deleted') {
  return {
    id: user.id,
    username: 'deleted_account',
    displayName: 'Deleted Account',
    email: undefined,
    bio: null,
    avatarUrl: null,
    avatarKind: 'ghost',
    statusText: null,
    birthDate: null,
    language: 'ru',
    online: false,
    lastSeen: null,
    createdAt: user.createdAt,
    isVerified: false,
    isAdmin: false,
    isSystem: false,
    deleted: true,
    banned: reason === 'banned',
    deletedAt: user.deletedAt || user.bannedAt || null
  };
}

export function publicUser(user, options = {}) {
  if (!user) return null;
  const { viewerId = null, isContact = false, revealDeleted = false } = options;
  const isSelf = viewerId && user.id === viewerId;
  const deleted = Boolean(user.deletedAt);
  const banned = Boolean(user.isBanned || user.bannedAt);
  const privacy = user.privacy || {};
  if ((deleted || banned) && !isSelf && !revealDeleted) return deletedAccount(user, banned ? 'banned' : 'deleted');

  const canSeeEmail = canSee(privacy.emailVisibility || 'NOBODY', isSelf, isContact);
  const canSeeBio = canSee(privacy.bioVisibility || 'EVERYONE', isSelf, isContact);
  const canSeeBirthDate = canSee(privacy.birthDateVisibility || 'CONTACTS', isSelf, isContact);

  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    email: canSeeEmail ? user.email : undefined,
    bio: canSeeBio ? user.bio : null,
    avatarUrl: canSee(privacy.profilePhotoVisibility || 'EVERYONE', isSelf, isContact) ? user.avatarUrl : null,
    avatarKind: deleted || banned ? 'ghost' : null,
    statusText: user.statusText,
    birthDate: canSeeBirthDate ? user.birthDate : null,
    language: user.language || 'ru',
    online: canSee(privacy.onlineVisibility || 'EVERYONE', isSelf, isContact) && !deleted && !banned ? user.online : false,
    lastSeen: canSee(privacy.lastSeenVisibility || 'EVERYONE', isSelf, isContact) ? user.lastSeen : null,
    createdAt: user.createdAt,
    isVerified: Boolean((user.isVerified || user.isSystem) && !deleted && !banned),
    isAdmin: Boolean(user.isAdmin && !deleted && !banned),
    isSystem: Boolean(user.isSystem),
    deleted,
    banned,
    deletedAt: user.deletedAt,
    bannedAt: user.bannedAt,
    privacy: isSelf ? privacy : undefined
  };
}

export function presentAttachment(attachment) {
  return attachment ? {
    id: attachment.id,
    type: attachment.type,
    url: attachment.url,
    originalName: attachment.originalName,
    mimeType: attachment.mimeType,
    size: attachment.size,
    duration: attachment.duration,
    width: attachment.width,
    height: attachment.height,
    waveform: attachment.waveform,
    createdAt: attachment.createdAt
  } : null;
}

export function presentMessage(message, viewerId) {
  if (!message) return null;
  const deleted = message.deletedForEveryone;
  return {
    id: message.id,
    chatId: message.chatId,
    senderId: message.senderId,
    sender: publicUser(message.sender, { viewerId }),
    replyToId: message.replyToId,
    replyTo: message.replyTo ? {
      id: message.replyTo.id,
      content: message.replyTo.deletedForEveryone ? 'This message was deleted' : message.replyTo.content,
      type: message.replyTo.type,
      sender: publicUser(message.replyTo.sender, { viewerId })
    } : null,
    forwardedFromId: message.forwardedFromId,
    forwardedFrom: message.forwardedFrom ? {
      id: message.forwardedFrom.id,
      sender: publicUser(message.forwardedFrom.sender, { viewerId })
    } : null,
    type: message.type,
    content: deleted ? 'This message was deleted' : message.content,
    status: message.status,
    isEdited: message.isEdited,
    deletedForEveryone: deleted,
    pinned: message.pinned,
    sentAsSystem: Boolean(message.sentAsSystem),
    createdAt: message.createdAt,
    updatedAt: message.updatedAt,
    attachments: deleted ? [] : (message.attachments || []).map(presentAttachment),
    reactions: message.reactions || [],
    receipts: message.receipts || []
  };
}
