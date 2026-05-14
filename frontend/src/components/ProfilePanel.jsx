import { useRef, useState } from 'react';
import { userApi } from '../api/users.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Avatar from './Avatar.jsx';
import Button from './Button.jsx';
import Input, { Textarea } from './Input.jsx';
import VerifiedBadge from './VerifiedBadge.jsx';

function toDateInput(value) {
  if (!value) return '';
  return new Date(value).toISOString().slice(0, 10);
}

export default function ProfilePanel() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const fileRef = useRef(null);
  const [form, setForm] = useState({
    username: user?.username || '',
    displayName: user?.displayName || '',
    bio: user?.bio || '',
    statusText: user?.statusText || '',
    birthDate: toDateInput(user?.birthDate),
    language: user?.language || localStorage.getItem('ars_language') || 'ru'
  });
  const [error, setError] = useState('');

  const save = async () => {
    try {
      const data = await userApi.updateMe(form);
      setUser(data.user);
      localStorage.setItem('ars_language', data.user.language || form.language || 'ru');
      window.dispatchEvent(new Event('ars:language'));
      toast?.push('Profile saved', 'success');
    } catch (err) { setError(err.message); }
  };
  const upload = async (file) => {
    const data = await userApi.uploadAvatar(file);
    setUser(data.user);
    toast?.push('Avatar updated', 'success');
  };
  return (
    <div className="panel-card profile-panel">
      {error && <div className="alert error">{error}</div>}
      <div className="own-profile-head"><Avatar user={user} size="xl" online={user?.online} /><h2>{user?.displayName} <VerifiedBadge user={user} size={20} /></h2>{user?.isAdmin && <span className="admin-note">Жёлтая админ-галочка включена</span>}</div>
      <input ref={fileRef} type="file" hidden accept="image/*" onChange={(e) => e.target.files[0] && upload(e.target.files[0])} />
      <div className="row gap"><Button variant="soft" onClick={() => fileRef.current.click()}>Change avatar</Button><Button variant="danger" onClick={async () => { const data = await userApi.removeAvatar(); setUser(data.user); }}>Remove</Button></div>
      <Input label="Display name" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} />
      <Input label="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
      <Textarea label="Bio / описание" value={form.bio || ''} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
      <Input label="Status text" value={form.statusText || ''} onChange={(e) => setForm({ ...form, statusText: e.target.value })} />
      <Input label="Birth date" type="date" value={form.birthDate || ''} onChange={(e) => setForm({ ...form, birthDate: e.target.value })} />
      <label className="field"><span>Language / язык</span><select value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}><option value="ru">Русский</option><option value="en">English</option><option value="uk">Українська</option><option value="kk">Қазақша</option></select></label>
      <div className="qr-card"><strong>@{user?.username}</strong><span>ARS-{user?.id?.slice(-8).toUpperCase()}</span></div>
      <Button onClick={save}>Save profile</Button>
    </div>
  );
}
