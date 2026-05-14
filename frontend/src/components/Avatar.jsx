import { Ghost } from 'lucide-react';
import { fileUrl } from '../api/client.js';

function initials(name = '?') {
  return name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || '?';
}

export default function Avatar({ user, src, name, online = false, size = 'md', kind }) {
  const deleted = Boolean(user?.deleted || user?.banned || kind === 'ghost' || user?.avatarKind === 'ghost');
  const displayName = deleted ? (user?.displayName || 'Deleted Account') : (name || user?.displayName || user?.username || 'Ars');
  const image = deleted ? null : (src || user?.avatarUrl);
  return (
    <span className={`avatar avatar-${size} ${deleted ? 'avatar-ghost' : ''}`} title={displayName}>
      {deleted ? <Ghost size={size === 'xl' ? 42 : size === 'sm' ? 16 : 24} /> : image ? <img src={fileUrl(image)} alt={displayName} /> : <b>{initials(displayName)}</b>}
      {online && !deleted && <i className="avatar-dot" />}
    </span>
  );
}
