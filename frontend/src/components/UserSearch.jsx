import { Ban, MessageCircle, Search, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { blockApi, contactApi, userApi } from '../api/users.js';
import { useToast } from '../context/ToastContext.jsx';
import Avatar from './Avatar.jsx';
import Button from './Button.jsx';
import VerifiedBadge from './VerifiedBadge.jsx';

export default function UserSearch({ onStartChat }) {
  const [q, setQ] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();

  const run = async (value = q) => {
    setQ(value);
    if (!value.trim()) return setUsers([]);
    setLoading(true);
    setError('');
    try {
      const data = await userApi.search(value);
      setUsers(data.users);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const addContact = async (u) => {
    await contactApi.add(u.id);
    toast?.push(`${u.displayName} added to contacts`, 'success');
  };

  const blockUser = async (u) => {
    await blockApi.add(u.id);
    toast?.push(`${u.displayName} blocked`, 'info');
  };

  return (
    <div className="panel-card">
      <div className="search-box full"><Search size={17} /><input value={q} onChange={(e) => run(e.target.value)} placeholder="Find by username or display name" /></div>
      {loading && <p className="muted-text">Searching...</p>}
      {error && <p className="error-text">{error}</p>}
      <div className="user-results">
        {users.map((u) => <div className="user-row" key={u.id}>
          <Avatar user={u} online={u.online} />
          <span><strong>{u.displayName} <VerifiedBadge user={u} /></strong><small>@{u.username}</small></span>
          <div className="row-actions">
            <Button variant="soft" size="sm" onClick={() => addContact(u)}><UserPlus size={15} /> Contact</Button>
            <Button variant="primary" size="sm" onClick={() => onStartChat?.(u)}><MessageCircle size={15} /> Chat</Button>
            <Button variant="danger" size="sm" onClick={() => blockUser(u)}><Ban size={15} /></Button>
          </div>
        </div>)}
        {!users.length && q && !loading && <p className="muted-text">No users found.</p>}
      </div>
    </div>
  );
}
