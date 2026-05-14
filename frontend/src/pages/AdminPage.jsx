import { Link } from 'react-router-dom';
import { Ban, CheckCircle, Inbox, Megaphone, RefreshCw, Send, ShieldCheck, Trash2, Undo2, Users, XCircle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { adminApi } from '../api/admin.js';
import Avatar from '../components/Avatar.jsx';
import Button from '../components/Button.jsx';
import Logo from '../components/Logo.jsx';
import VerifiedBadge from '../components/VerifiedBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function AdminPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [chats, setChats] = useState([]);
  const [appeals, setAppeals] = useState([]);
  const [tab, setTab] = useState('users');
  const [content, setContent] = useState('');
  const [broadcast, setBroadcast] = useState(true);
  const [targetChatId, setTargetChatId] = useState('');
  const [error, setError] = useState('');

  const activeChats = useMemo(() => chats.filter((chat) => !chat.isDeleted), [chats]);
  const openAppeals = useMemo(() => appeals.filter((appeal) => appeal.status === 'OPEN'), [appeals]);

  const load = async () => {
    if (!user?.isAdmin) return;
    setError('');
    try {
      const [s, u, c, a] = await Promise.all([adminApi.stats(), adminApi.users(true), adminApi.chats(true), adminApi.appeals()]);
      setStats(s.stats);
      setUsers(u.users);
      setChats(c.chats);
      setAppeals(a.appeals);
    } catch (err) { setError(err.message); }
  };

  useEffect(() => { load(); }, [user?.isAdmin]);

  const deleteUser = async (target) => {
    const reason = window.prompt('Reason for deletion', 'Deleted by admin') || 'Deleted by admin';
    await adminApi.deleteUser(target.id, reason);
    toast?.push('User marked as deleted. Appeal screen was sent to the user.', 'success');
    load();
  };

  const restoreUser = async (target) => {
    await adminApi.restoreUser(target.id);
    toast?.push('User restored', 'success');
    load();
  };

  const banUser = async (target) => {
    const reason = window.prompt('Reason for ban', 'Banned by admin') || 'Banned by admin';
    await adminApi.banUser(target.id, reason);
    toast?.push('User banned and appeal screen was sent', 'success');
    load();
  };

  const unbanUser = async (target) => {
    await adminApi.unbanUser(target.id);
    toast?.push('User unbanned', 'success');
    load();
  };

  const deleteChat = async (chat) => {
    const reason = window.prompt('Reason for chat/channel deletion', 'Нарушение правил ArsMessage') || 'Deleted by admin';
    await adminApi.deleteChat(chat.id, reason);
    toast?.push('Chat/channel marked as deleted', 'success');
    load();
  };

  const restoreChat = async (chat) => {
    await adminApi.restoreChat(chat.id);
    toast?.push('Chat/channel restored', 'success');
    load();
  };

  const sendOfficial = async () => {
    try {
      await adminApi.sendOfficial({ content, broadcast, chatId: broadcast ? undefined : targetChatId });
      setContent('');
      toast?.push(broadcast ? 'Broadcast sent as ArsMessage' : 'Message sent as ArsMessage', 'success');
      load();
    } catch (err) { setError(err.message); }
  };

  const updateAppeal = async (appeal, status, restoreAccount = false) => {
    const defaultNote = restoreAccount ? 'Account restored after appeal' : status === 'REJECTED' ? 'Appeal rejected' : 'Appeal reviewed';
    const adminNote = window.prompt('Admin note', defaultNote) || defaultNote;
    await adminApi.updateAppeal(appeal.id, { status, adminNote, restoreAccount });
    toast?.push(restoreAccount ? 'Appeal approved and account restored' : 'Appeal updated', 'success');
    load();
  };

  if (!user?.isAdmin) {
    return <main className="settings-page"><header><Logo /><Link to="/app"><Button variant="soft">Back to chats</Button></Link></header><div className="panel-card stack"><ShieldCheck size={34} /><h1>Admin panel is locked</h1><p className="muted-text">Open the official ArsMessage chat and send the JWT_SECRET value from backend/.env. The app will give your profile a yellow admin checkmark and unlock this page.</p></div></main>;
  }

  return (
    <main className="settings-page admin-page">
      <header><Logo /><div className="row gap"><Button variant="soft" onClick={load}><RefreshCw size={16} /> Refresh</Button><Link to="/app"><Button variant="soft">Back to chats</Button></Link></div></header>
      <h1>Admin panel <VerifiedBadge user={user} size={24} /></h1>
      {error && <div className="alert error">{error}</div>}
      {stats && <div className="admin-stats">
        <article><strong>{stats.users}</strong><span>users</span></article>
        <article><strong>{stats.deletedUsers}</strong><span>deleted users</span></article>
        <article><strong>{stats.bannedUsers || 0}</strong><span>banned users</span></article>
        <article><strong>{stats.chats}</strong><span>chats</span></article>
        <article><strong>{stats.channels}</strong><span>channels</span></article>
        <article><strong>{stats.deletedChats}</strong><span>deleted chats</span></article>
        <article><strong>{stats.messages}</strong><span>messages</span></article>
        <article><strong>{stats.openAppeals || 0}</strong><span>open appeals</span></article>
        <article><strong>{stats.appeals || 0}</strong><span>appeals</span></article>
      </div>}

      <section className="panel-card stack">
        <h2><Megaphone size={20} /> Write as ArsMessage</h2>
        <label className="switch-row"><span>Broadcast to official chats</span><input type="checkbox" checked={broadcast} onChange={(e) => setBroadcast(e.target.checked)} /></label>
        {!broadcast && <label className="field"><span>Target chat/channel</span><select value={targetChatId} onChange={(e) => setTargetChatId(e.target.value)}><option value="">Choose chat</option>{activeChats.map((chat) => <option key={chat.id} value={chat.id}>{chat.title} ({chat.type})</option>)}</select></label>}
        <label className="field"><span>Message</span><textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Official ArsMessage message" /></label>
        <Button onClick={sendOfficial} disabled={!content.trim() || (!broadcast && !targetChatId)}><Send size={16} /> Send as ArsMessage</Button>
      </section>

      <div className="segmented admin-tabs">
        <button className={tab === 'users' ? 'active' : ''} onClick={() => setTab('users')}><Users size={15} /> Users</button>
        <button className={tab === 'chats' ? 'active' : ''} onClick={() => setTab('chats')}><Megaphone size={15} /> Chats and channels</button>
        <button className={tab === 'appeals' ? 'active' : ''} onClick={() => setTab('appeals')}><Inbox size={15} /> Appeals {openAppeals.length ? `(${openAppeals.length})` : ''}</button>
      </div>

      {tab === 'users' && <section className="admin-list">
        {users.map((u) => <article className={`admin-row ${u.deleted || u.banned ? 'deleted' : ''}`} key={u.id}>
          <Avatar user={u} />
          <div><strong>{u.displayName} <VerifiedBadge user={u} /></strong><small>@{u.username} · {u.email}</small>{u.deleted && <em>Deleted: {u.deletedReason || 'no reason'}</em>}{u.banned && <em>Banned: {u.bannedReason || 'no reason'}</em>}</div>
          <div className="row-actions">
            {(u.deleted || u.banned) ? <Button variant="soft" size="sm" onClick={() => restoreUser(u)}><Undo2 size={15} /> Restore</Button> : <Button variant="danger" size="sm" onClick={() => deleteUser(u)}><Trash2 size={15} /> Delete</Button>}
            {u.banned ? <Button variant="soft" size="sm" onClick={() => unbanUser(u)}><Undo2 size={15} /> Unban</Button> : <Button variant="danger" size="sm" onClick={() => banUser(u)}><Ban size={15} /> Ban</Button>}
          </div>
        </article>)}
      </section>}

      {tab === 'chats' && <section className="admin-list">
        {chats.map((chat) => <article className={`admin-row ${chat.isDeleted ? 'deleted' : ''}`} key={chat.id}>
          <Avatar src={chat.avatarUrl} kind={chat.avatarKind} name={chat.title} />
          <div><strong>{chat.title}</strong><small>{chat.type} · {chat.members?.length || 0} members</small>{chat.isDeleted && <em>Deleted: {chat.deletedReason || 'no reason'}</em>}</div>
          {chat.isDeleted ? <Button variant="soft" size="sm" onClick={() => restoreChat(chat)}><Undo2 size={15} /> Restore</Button> : <Button variant="danger" size="sm" onClick={() => deleteChat(chat)}><Trash2 size={15} /> Delete</Button>}
        </article>)}
      </section>}

      {tab === 'appeals' && <section className="admin-list">
        {appeals.length === 0 && <div className="panel-card muted-text">No appeals yet.</div>}
        {appeals.map((appeal) => <article className={`admin-row appeal-row ${appeal.status !== 'OPEN' ? 'deleted' : ''}`} key={appeal.id}>
          <Avatar user={appeal.user || { displayName: appeal.displayName || appeal.username || 'Appeal' }} kind={appeal.user ? undefined : 'ghost'} />
          <div>
            <strong>{appeal.displayName || appeal.username || 'Unknown account'} <span className={`appeal-status status-${appeal.status.toLowerCase()}`}>{appeal.status}</span></strong>
            <small>@{appeal.username || 'unknown'} · {appeal.email || 'no email'} · {new Date(appeal.createdAt).toLocaleString()}</small>
            {appeal.reason && <em>Reason: {appeal.reason}</em>}
            <p>{appeal.message}</p>
            {appeal.adminNote && <em>Admin note: {appeal.adminNote}</em>}
          </div>
          <div className="row-actions">
            <Button variant="soft" size="sm" onClick={() => updateAppeal(appeal, 'REVIEWED')}><CheckCircle size={15} /> Reviewed</Button>
            <Button variant="soft" size="sm" onClick={() => updateAppeal(appeal, 'APPROVED', true)}><Undo2 size={15} /> Restore</Button>
            <Button variant="danger" size="sm" onClick={() => updateAppeal(appeal, 'REJECTED')}><XCircle size={15} /> Reject</Button>
          </div>
        </article>)}
      </section>}
    </main>
  );
}
