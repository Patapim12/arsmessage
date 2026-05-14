import { Check, CheckCheck, Clock3, Forward, MoreHorizontal, Pin, Reply, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from './Avatar.jsx';
import MediaPreview from './MediaPreview.jsx';
import VoicePlayer from './VoicePlayer.jsx';
import VideoCircleMessage from './VideoCircleMessage.jsx';
import VerifiedBadge from './VerifiedBadge.jsx';

const reactions = ['\u{1F44D}', '\u{2764}\u{FE0F}', '\u{1F604}', '\u{1F525}', '\u{1F44F}', '\u{1F914}'];

function StatusIcon({ status }) {
  if (status === 'SENDING') return <Clock3 className="status-icon" size={14} title="Sending" />;
  if (status === 'SENT') return <Check className="status-icon" size={14} title="Sent" />;
  return <CheckCheck className={`status-icon ${status === 'READ' ? 'read' : ''}`} size={14} title={status === 'READ' ? 'Read' : 'Delivered'} />;
}

export default function MessageBubble({ message, onReact, onEdit, onDelete, onPin, onReply, onForward, onOpenProfile }) {
  const { user } = useAuth();
  const mine = message.senderId === user?.id;
  const [menu, setMenu] = useState(false);
  const grouped = (message.reactions || []).reduce((acc, r) => {
    acc[r.reaction] = (acc[r.reaction] || 0) + 1;
    return acc;
  }, {});
  const senderName = message.sender?.displayName || 'Deleted user';

  return (
    <div className={`message-row ${mine ? 'mine' : ''} ${message.sentAsSystem ? 'system-message' : ''}`}>
      {!mine && <button className="avatar-button" onClick={() => onOpenProfile?.(message.sender)} title="Open profile"><Avatar user={message.sender} size="sm" /></button>}
      <div className={`message-bubble ${mine ? 'mine' : ''}`}>
        {message.replyTo && <div className="reply-box"><Reply size={13} /> {message.replyTo.sender?.displayName}: {message.replyTo.content || message.replyTo.type}</div>}
        {message.forwardedFrom && <div className="forward-box"><Forward size={13} /> Forwarded from {message.forwardedFrom.sender?.displayName || 'user'}</div>}
        {!mine && <button className="sender-name sender-button" onClick={() => onOpenProfile?.(message.sender)}>{senderName} <VerifiedBadge user={message.sender} /></button>}
        {message.pinned && <span className="pin-line"><Pin size={13} /> Pinned</span>}
        {message.content && <p>{message.content}</p>}
        {message.attachments?.map((a) => {
          if (a.type === 'VOICE') return <VoicePlayer key={a.id || a.url} attachment={a} />;
          if (a.type === 'VIDEO_NOTE') return <VideoCircleMessage key={a.id || a.url} attachment={a} />;
          return <MediaPreview key={a.id || a.url} attachment={a} />;
        })}
        <div className="message-meta">
          <span>{new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          {message.isEdited && <span>edited</span>}
          {mine && <StatusIcon status={message.status} />}
          <button className="bubble-more" onClick={() => setMenu((v) => !v)}><MoreHorizontal size={15} /></button>
        </div>
        {Object.keys(grouped).length > 0 && <div className="reaction-row">{Object.entries(grouped).map(([r, n]) => <button key={r} onClick={() => onReact(message, r)}>{r} {n}</button>)}</div>}
        {menu && <div className="bubble-menu">
          <div>{reactions.map((r) => <button key={r} onClick={() => { onReact(message, r); setMenu(false); }}>{r}</button>)}</div>
          <button onClick={() => { onReply(message); setMenu(false); }}><Reply size={14} /> Reply</button>
          <button onClick={() => { onForward(message); setMenu(false); }}><Forward size={14} /> Forward</button>
          {mine && !message.deletedForEveryone && <button onClick={() => { const text = window.prompt('Edit message', message.content || ''); if (text !== null) onEdit(message, text); setMenu(false); }}>Edit</button>}
          <button onClick={() => { onPin(message, !message.pinned); setMenu(false); }}>{message.pinned ? 'Unpin' : 'Pin'}</button>
          <button onClick={() => { onDelete(message, mine ? 'everyone' : 'me'); setMenu(false); }}><Trash2 size={14} /> Delete {mine ? 'for everyone' : 'for me'}</button>
        </div>}
      </div>
    </div>
  );
}
