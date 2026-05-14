import { BadgeCheck } from 'lucide-react';

export default function VerifiedBadge({ user, size = 15 }) {
  if (!user?.isVerified && !user?.isAdmin && !user?.isSystem) return null;
  const label = user.isAdmin ? 'Admin verified' : user.isSystem ? 'Official ArsMessage' : 'Verified';
  return <BadgeCheck className={`verified-badge ${user.isAdmin ? 'admin' : user.isSystem ? 'official' : ''}`} size={size} aria-label={label} title={label} />;
}
