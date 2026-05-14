import { useEffect, useState } from 'react';
import { AtSign, CalendarDays, Info, Mail, MessageCircle, ShieldCheck } from 'lucide-react';
import { userApi } from '../api/users.js';
import Avatar from './Avatar.jsx';
import Button from './Button.jsx';
import OnlineStatus from './OnlineStatus.jsx';
import VerifiedBadge from './VerifiedBadge.jsx';

function dateOnly(value) {
  if (!value) return '';
  return new Date(value).toLocaleDateString();
}

export default function UserProfileCard({ user, onStartChat }) {
  const [profile, setProfile] = useState(user);
  const [error, setError] = useState('');

  useEffect(() => {
    setProfile(user);
    setError('');
    if (user?.id && !user.deleted && !user.banned && !user.isSystem) {
      userApi.get(user.id).then((data) => setProfile(data.user)).catch((err) => setError(err.message));
    }
  }, [user?.id]);

  if (!profile) return <div className="empty-state small">Profile unavailable.</div>;
  return (
    <div className="public-profile-card">
      {error && <div className="alert error">{error}</div>}
      <div className="profile-hero">
        <Avatar user={profile} size="xl" online={profile.online} />
        <div>
          <h2>{profile.displayName} <VerifiedBadge user={profile} size={20} /></h2>
          <OnlineStatus user={profile} />
          <p className="muted-text"><AtSign size={14} /> @{profile.username}</p>
        </div>
      </div>
      {profile.isAdmin && <div className="admin-note"><ShieldCheck size={16} /> Администратор ArsMessage</div>}
      {profile.isSystem && <div className="official-note"><ShieldCheck size={16} /> Официальный аккаунт ArsMessage</div>}
      {(profile.deleted || profile.banned) && <div className="alert error">Этот профиль скрыт: Deleted Account.</div>}
      {profile.statusText && <p className="profile-status">{profile.statusText}</p>}
      {profile.bio && <p className="profile-bio"><Info size={14} /> {profile.bio}</p>}
      <div className="profile-details">
        {profile.email && <span><Mail size={14} /> {profile.email}</span>}
        {profile.birthDate && <span><CalendarDays size={14} /> День рождения: {dateOnly(profile.birthDate)}</span>}
        <span><CalendarDays size={14} /> В ArsMessage с {dateOnly(profile.createdAt)}</span>
      </div>
      {!profile.deleted && !profile.banned && !profile.isSystem && <Button variant="primary" onClick={() => onStartChat?.(profile)}><MessageCircle size={16} /> Message</Button>}
    </div>
  );
}
