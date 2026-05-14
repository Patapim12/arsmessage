import { MessageCircle, Trash2 } from 'lucide-react';
import Avatar from './Avatar.jsx';
import Button from './Button.jsx';

export default function ContactList({ contacts, onRemove, onChat }) {
  if (!contacts.length) return <div className="empty-state small">No contacts yet. Search users and add them.</div>;
  return (
    <div className="panel-card">
      {contacts.map((contact) => <div className="user-row" key={contact.id}>
        <Avatar user={contact.user} online={contact.user?.online} />
        <span><strong>{contact.user?.displayName}</strong><small>@{contact.user?.username}</small></span>
        <div className="row-actions">
          <Button variant="primary" size="sm" onClick={() => onChat(contact.user)}><MessageCircle size={15} /> Chat</Button>
          <Button variant="danger" size="sm" onClick={() => onRemove(contact.user.id)}><Trash2 size={15} /></Button>
        </div>
      </div>)}
    </div>
  );
}
