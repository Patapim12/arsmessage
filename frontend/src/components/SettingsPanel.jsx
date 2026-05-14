import { Link } from 'react-router-dom';
import { Search, Shield, ShieldCheck, User, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import LanguageSelect from './LanguageSelect.jsx';

export default function SettingsPanel() {
  const { user } = useAuth();
  return (
    <div className="panel-card stack">
      <div className="row gap"><ThemeToggle /><LanguageSelect /></div>
      <Link className="settings-link" to="/profile"><User size={18} /> Profile</Link>
      <Link className="settings-link" to="/privacy"><Shield size={18} /> Privacy and security</Link>
      <Link className="settings-link" to="/contacts"><Users size={18} /> Contacts</Link>
      <Link className="settings-link" to="/search"><Search size={18} /> User search</Link>
      {user?.isAdmin && <Link className="settings-link admin-settings-link" to="/admin"><ShieldCheck size={18} /> Admin panel</Link>}
      <p className="muted-text">ArsMessage keeps every uploaded file and every SQLite record on your local machine.</p>
    </div>
  );
}
