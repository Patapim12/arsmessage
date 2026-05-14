import { useEffect, useState } from 'react';
import { Eye, Lock, MessageCircle, UserRound } from 'lucide-react';
import { privacyApi } from '../api/users.js';
import { useToast } from '../context/ToastContext.jsx';
import Button from './Button.jsx';

function Select({ label, value, onChange, children }) {
  return <label className="field"><span>{label}</span><select value={value} onChange={(e) => onChange(e.target.value)}>{children}</select></label>;
}

function Section({ icon, title, children }) {
  return <section className="privacy-section"><h3>{icon} {title}</h3>{children}</section>;
}

export default function PrivacySettingsForm() {
  const [privacy, setPrivacy] = useState(null);
  const [error, setError] = useState('');
  const toast = useToast();
  const vis = <><option value="EVERYONE">Everyone / все</option><option value="CONTACTS">Contacts only / контакты</option><option value="NOBODY">Nobody / никто</option></>;
  const messageVis = <><option value="EVERYONE">Everyone / все</option><option value="CONTACTS">Contacts only / контакты</option><option value="NOBODY">Nobody / никто</option></>;

  useEffect(() => { privacyApi.get().then((d) => setPrivacy(d.privacy)).catch((err) => setError(err.message)); }, []);
  if (error) return <div className="panel-card error-text">{error}</div>;
  if (!privacy) return <div className="panel-card">Loading privacy settings...</div>;

  const update = (key, value) => setPrivacy((p) => ({ ...p, [key]: value }));
  const save = async () => {
    const data = await privacyApi.update(privacy);
    setPrivacy(data.privacy);
    toast?.push('Privacy settings saved', 'success');
  };

  return (
    <div className="panel-card stack">
      <p className="muted-text">Настройки сделаны в стиле Telegram: отдельно видимость профиля, активность, сообщения и служебные индикаторы.</p>
      <Section icon={<Eye size={18} />} title="Visibility">
        <Select label="Who can see my online status" value={privacy.onlineVisibility} onChange={(v) => update('onlineVisibility', v)}>{vis}</Select>
        <Select label="Who can see my last seen" value={privacy.lastSeenVisibility} onChange={(v) => update('lastSeenVisibility', v)}>{vis}</Select>
        <Select label="Who can see my profile photo" value={privacy.profilePhotoVisibility} onChange={(v) => update('profilePhotoVisibility', v)}>{vis}</Select>
      </Section>
      <Section icon={<UserRound size={18} />} title="Profile card">
        <Select label="Who can see my email" value={privacy.emailVisibility || 'NOBODY'} onChange={(v) => update('emailVisibility', v)}>{vis}</Select>
        <Select label="Who can see my birthday" value={privacy.birthDateVisibility || 'CONTACTS'} onChange={(v) => update('birthDateVisibility', v)}>{vis}</Select>
        <Select label="Who can see my bio/description" value={privacy.bioVisibility || 'EVERYONE'} onChange={(v) => update('bioVisibility', v)}>{vis}</Select>
      </Section>
      <Section icon={<MessageCircle size={18} />} title="Messages and invites">
        <Select label="Who can send me messages" value={privacy.messagePermission} onChange={(v) => update('messagePermission', v)}>{messageVis}</Select>
        <Select label="Who can invite me to groups/channels" value={privacy.invitePermission || 'EVERYONE'} onChange={(v) => update('invitePermission', v)}>{vis}</Select>
        <Select label="Who can forward my messages" value={privacy.forwardPermission || 'EVERYONE'} onChange={(v) => update('forwardPermission', v)}>{vis}</Select>
      </Section>
      <Section icon={<Lock size={18} />} title="Confidentiality toggles">
        {[
          ['readReceipts', 'Read receipts'],
          ['typingIndicators', 'Typing indicator'],
          ['discoverByUsername', 'Discoverable by username']
        ].map(([key, label]) => <label key={key} className="switch-row"><span>{label}</span><input type="checkbox" checked={Boolean(privacy[key])} onChange={(e) => update(key, e.target.checked)} /></label>)}
      </Section>
      <Button onClick={save}>Save privacy</Button>
    </div>
  );
}
