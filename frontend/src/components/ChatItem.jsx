import { BellOff, Megaphone, Pin, ShieldCheck, Users } from 'lucide-react';
import Avatar from './Avatar.jsx';
import VerifiedBadge from './VerifiedBadge.jsx';

function preview(message) {
  if (!message) return 'No messages yet';
  if (message.deletedForEveryone) return 'Message deleted';
  if (message.content) return message.content;
  const label = message.type?.replace('_', ' ').toLowerCase() || 'attachment';
  return `${label} message`;
}

function TypeBadge({ chat }) {
  if (chat.isDeleted) return <span className="chat-type-badge deleted">deleted</span>;
  if (chat.isOfficial || chat.type === 'OFFICIAL') return <span className="chat-type-badge official"><ShieldCheck size={12} /> official</span>;
  if (chat.type === 'CHANNEL') return <span className="chat-type-badge"><Megaphone size={12} /> channel</span>;
  if (chat.type === 'GROUP') return <span className="chat-type-badge"><Users size={12} /> group</span>;
  return null;
}

function badgeUser(chat) {
  if (chat.type === 'PRIVATE') return chat.members?.find((m) => m.userId !== chat.currentMember?.userId)?.user;
  if (chat.isOfficial || chat.type === 'OFFICIAL') return chat.members?.find((m) => m.user?.isSystem)?.user;
  return null;
}

export default function ChatItem({ chat, active, onClick }) {
  const lastTime = chat.lastMessage ? new Date(chat.lastMessage.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
  const userForBadge = badgeUser(chat);
  return (
    <button className={`chat-item ${active ? 'active' : ''} ${chat.isDeleted ? 'deleted' : ''}`} onClick={onClick}>
      <Avatar src={chat.avatarUrl} kind={chat.avatarKind} name={chat.title} online={!chat.isDeleted && chat.type === 'PRIVATE' && chat.members.some((m) => m.user.online && m.userId !== chat.currentMember?.userId)} />
      <span className="chat-item-main">
        <span className="chat-item-top"><strong>{chat.title} <VerifiedBadge user={userForBadge} /></strong><small>{lastTime}</small></span>
        <span className="chat-preview">{chat.isDeleted ? (chat.deletedReason || 'Deleted chat') : preview(chat.lastMessage)}</span>
        <TypeBadge chat={chat} />
      </span>
      <span className="chat-badges">
        {active && <span className="selected-check">✓</span>}
        {chat.currentMember?.isPinned && <Pin size={14} />}
        {chat.currentMember?.isMuted && <BellOff size={14} />}
        {chat.unreadCount > 0 && <b className="unread-badge">{chat.unreadCount}</b>}
      </span>
    </button>
  );
}
