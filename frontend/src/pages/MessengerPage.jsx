import { Link } from 'react-router-dom';
import { Archive, Bell, BellOff, Check, Copy, Crown, Forward, LogOut, Megaphone, Menu, Pin, Plus, RotateCw, Search, Settings, Settings2, ShieldCheck, UserPlus, Users, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { chatApi } from '../api/chats.js';
import { contactApi, userApi } from '../api/users.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Avatar from '../components/Avatar.jsx';
import Button from '../components/Button.jsx';
import ChatList from '../components/ChatList.jsx';
import Logo from '../components/Logo.jsx';
import MessageBubble from '../components/MessageBubble.jsx';
import MessageInput from '../components/MessageInput.jsx';
import Modal from '../components/Modal.jsx';
import OnlineStatus from '../components/OnlineStatus.jsx';
import TypingIndicator from '../components/TypingIndicator.jsx';
import UserProfileCard from '../components/UserProfileCard.jsx';
import UserSearch from '../components/UserSearch.jsx';
import VerifiedBadge from '../components/VerifiedBadge.jsx';
import LanguageSelect from '../components/LanguageSelect.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

function EmptyChat() {
  const { t } = useLanguage();
  return <div className="empty-chat"><Logo /><h2>{t('selectChat')}</h2><p>{t('selectChatHint')}</p></div>;
}

function GroupModal({ open, onClose, onCreated }) {
  const { t } = useLanguage();
  const [kind, setKind] = useState('GROUP');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [contacts, setContacts] = useState([]);
  const [members, setMembers] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => { if (open) contactApi.list().then((d) => setContacts(d.contacts)); }, [open]);
  const create = async () => {
    try {
      setError('');
      const payload = { title, description, memberIds: kind === 'GROUP' ? members : [] };
      const data = kind === 'CHANNEL' ? await chatApi.channel(payload) : await chatApi.group(payload);
      onCreated(data.chat);
      setTitle('');
      setDescription('');
      setMembers([]);
      setKind('GROUP');
      onClose();
    } catch (err) { setError(err.message); }
  };
  return (
    <Modal open={open} title={t('createChat')} onClose={onClose}>
      <div className="stack">
        {error && <div className="alert error">{error}</div>}
        <div className="segmented">
          <button className={kind === 'GROUP' ? 'active' : ''} onClick={() => setKind('GROUP')}><Users size={15} /> {t('group')}</button>
          <button className={kind === 'CHANNEL' ? 'active' : ''} onClick={() => setKind('CHANNEL')}><Megaphone size={15} /> {t('channel')}</button>
        </div>
        <label className="field"><span>{kind === 'CHANNEL' ? t('channelName') : t('groupName')}</span><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={kind === 'CHANNEL' ? 'News channel' : 'Project team'} /></label>
        <label className="field"><span>{t('description')}</span><textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t('optionalDescription')} /></label>
        {kind === 'GROUP' && <div className="mini-list">
          {contacts.map((c) => <label key={c.id} className="check-row"><input type="checkbox" checked={members.includes(c.user.id)} onChange={(e) => setMembers((prev) => e.target.checked ? [...prev, c.user.id] : prev.filter((id) => id !== c.user.id))} /><Avatar user={c.user} size="sm" /> {c.user.displayName}</label>)}
          {!contacts.length && <p className="muted-text">You can create an empty group now and add members later.</p>}
        </div>}
        {kind === 'CHANNEL' && <p className="muted-text"><Megaphone size={14} /> Channels start without participants. Only admins can post.</p>}
        <Button onClick={create} disabled={!title.trim()}>{kind === 'CHANNEL' ? t('createChannel') : t('createGroup')}</Button>
      </div>
    </Modal>
  );
}

function ForwardModal({ open, message, chats, onClose, onForward }) {
  return (
    <Modal open={open} title="Forward message" onClose={onClose}>
      <div className="stack">
        <div className="forward-preview"><Forward size={16} /> {message?.content || message?.type}</div>
        <div className="mini-list">
          {chats.filter((chat) => !chat.isDeleted).map((chat) => <button key={chat.id} className="forward-chat" onClick={() => onForward(chat)}><Avatar src={chat.avatarUrl} name={chat.title} size="sm" /><span>{chat.title}</span></button>)}
        </div>
      </div>
    </Modal>
  );
}

function ChannelSettingsModal({ open, chat, onClose, onUpdated }) {
  const [form, setForm] = useState({});
  const [contacts, setContacts] = useState([]);
  const [adminId, setAdminId] = useState('');
  const [adminRights, setAdminRights] = useState({ canPostMessages: true, canEditMessages: true, canDeleteMessages: true, canInviteUsers: true, canPinMessages: true, canManageChat: false });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !chat) return;
    setForm({
      title: chat.title || '',
      description: chat.description || '',
      username: chat.username || '',
      isPublic: Boolean(chat.isPublic),
      signMessages: Boolean(chat.signMessages),
      reactionsEnabled: chat.reactionsEnabled !== false,
      slowModeSeconds: chat.slowModeSeconds || 0
    });
    contactApi.list().then((d) => setContacts(d.contacts || [])).catch(() => setContacts([]));
  }, [open, chat?.id]);

  if (!chat) return null;
  const admins = (chat.members || []).filter((m) => ['OWNER', 'ADMIN'].includes(m.role));
  const possibleAdmins = contacts.filter((c) => !admins.some((m) => m.userId === c.user.id));

  const save = async (extra = {}) => {
    try {
      setError('');
      const data = await chatApi.channelSettings(chat.id, { ...form, ...extra });
      onUpdated(data.chat);
    } catch (err) { setError(err.message); }
  };

  const addAdmin = async () => {
    if (!adminId) return;
    try {
      setError('');
      const data = await chatApi.addChannelAdmin(chat.id, { userId: adminId, ...adminRights });
      setAdminId('');
      onUpdated(data.chat);
    } catch (err) { setError(err.message); }
  };

  const removeAdmin = async (userId) => {
    try {
      setError('');
      const data = await chatApi.removeChannelAdmin(chat.id, userId);
      onUpdated(data.chat);
    } catch (err) { setError(err.message); }
  };

  return (
    <Modal open={open} title="Channel settings" onClose={onClose}>
      <div className="stack channel-settings">
        {error && <div className="alert error">{error}</div>}
        <p className="muted-text">Настройки каналов как в Telegram: публичность, ссылка, подписи, реакции, slow mode и администраторы с правами.</p>
        <label className="field"><span>Channel name</span><input value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
        <label className="field"><span>Description</span><textarea value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
        <label className="field"><span>Public username</span><input value={form.username || ''} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="my_channel" /></label>
        <div className="settings-grid two">
          <label className="switch-row"><span>Public channel</span><input type="checkbox" checked={Boolean(form.isPublic)} onChange={(e) => setForm({ ...form, isPublic: e.target.checked })} /></label>
          <label className="switch-row"><span>Sign messages</span><input type="checkbox" checked={Boolean(form.signMessages)} onChange={(e) => setForm({ ...form, signMessages: e.target.checked })} /></label>
          <label className="switch-row"><span>Reactions enabled</span><input type="checkbox" checked={form.reactionsEnabled !== false} onChange={(e) => setForm({ ...form, reactionsEnabled: e.target.checked })} /></label>
          <label className="field"><span>Slow mode, seconds</span><input type="number" min="0" max="3600" value={form.slowModeSeconds || 0} onChange={(e) => setForm({ ...form, slowModeSeconds: e.target.value })} /></label>
        </div>
        <div className="invite-row">
          <span><Copy size={15} /> Invite link: <b>{chat.inviteLink || 'not generated'}</b></span>
          <Button variant="soft" onClick={() => save({ rotateInviteLink: true })}><RotateCw size={15} /> Rotate</Button>
        </div>
        <Button onClick={() => save()}>Save channel settings</Button>

        <h3><Crown size={18} /> Admins</h3>
        <div className="mini-list">
          {admins.map((m) => <div key={m.id} className="user-row">
            <Avatar user={m.user} size="sm" />
            <span><b>{m.user.displayName}</b><small>{m.role} {m.canManageChat ? '· can manage' : ''}</small></span>
            {m.role === 'ADMIN' && <Button variant="danger" onClick={() => removeAdmin(m.userId)}>Remove admin</Button>}
          </div>)}
        </div>
        <div className="admin-rights">
          <label className="field"><span>Add admin from contacts</span><select value={adminId} onChange={(e) => setAdminId(e.target.value)}><option value="">Select contact</option>{possibleAdmins.map((c) => <option key={c.id} value={c.user.id}>{c.user.displayName}</option>)}</select></label>
          <div className="settings-grid two">
            {Object.keys(adminRights).map((key) => <label key={key} className="switch-row"><span>{key.replace(/([A-Z])/g, ' $1')}</span><input type="checkbox" checked={Boolean(adminRights[key])} onChange={(e) => setAdminRights({ ...adminRights, [key]: e.target.checked })} /></label>)}
          </div>
          <Button variant="soft" onClick={addAdmin} disabled={!adminId}><UserPlus size={16} /> Add admin</Button>
        </div>
      </div>
    </Modal>
  );
}

function AddMembersModal({ open, chat, viewerId, onClose, onUpdated }) {
  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState('');
  const [results, setResults] = useState([]);
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();

  const existingIds = useMemo(() => new Set((chat?.members || []).filter((m) => !m.leftAt).map((m) => m.userId)), [chat?.id, chat?.members]);
  const candidatesFromContacts = useMemo(() => {
    const unique = new Map();
    for (const contact of contacts || []) {
      const contactUser = contact.user;
      if (!contactUser || contactUser.id === viewerId || contactUser.isSystem || existingIds.has(contactUser.id)) continue;
      unique.set(contactUser.id, contactUser);
    }
    return [...unique.values()];
  }, [contacts, existingIds, viewerId]);

  useEffect(() => {
    if (!open || !chat) return;
    setSelected([]);
    setSearch('');
    setResults([]);
    setError('');
    contactApi.list().then((data) => setContacts(data.contacts || [])).catch(() => setContacts([]));
  }, [open, chat?.id]);

  const runSearch = async (value) => {
    setSearch(value);
    if (!value.trim()) return setResults([]);
    setLoading(true);
    setError('');
    try {
      const data = await userApi.search(value);
      setResults((data.users || []).filter((foundUser) => foundUser.id !== viewerId && !foundUser.isSystem && !existingIds.has(foundUser.id)));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleSelected = (userId) => {
    setSelected((prev) => prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]);
  };

  const submit = async () => {
    if (!chat || !selected.length) return;
    setSaving(true);
    setError('');
    try {
      const data = await chatApi.addMembers(chat.id, selected);
      onUpdated(data.chat);
      toast?.push(data.addedCount ? `Added ${data.addedCount} member${data.addedCount === 1 ? '' : 's'}` : 'Selected users are already members', 'success');
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!chat) return null;
  const visibleResults = results.filter((foundUser) => !candidatesFromContacts.some((contactUser) => contactUser.id === foundUser.id));
  const memberLabel = chat.type === 'CHANNEL' ? 'subscribers' : 'members';

  const renderUserRow = (candidate) => {
    const picked = selected.includes(candidate.id);
    return <button key={candidate.id} className={`user-row selectable ${picked ? 'selected' : ''}`} onClick={() => toggleSelected(candidate.id)} type="button">
      <Avatar user={candidate} size="sm" online={candidate.online} />
      <span><strong>{candidate.displayName} <VerifiedBadge user={candidate} /></strong><small>@{candidate.username}</small></span>
      <b className="selection-dot">{picked ? <Check size={16} /> : <UserPlus size={16} />}</b>
    </button>;
  };

  return (
    <Modal open={open} title={chat.type === 'CHANNEL' ? 'Add channel subscribers' : 'Add group members'} onClose={onClose}>
      <div className="stack add-members-modal">
        {error && <div className="alert error">{error}</div>}
        <div className="member-summary">
          <Users size={18} />
          <span><b>{chat.members?.filter((m) => !m.leftAt).length || 0}</b> current {memberLabel}</span>
        </div>
        {chat.type === 'CHANNEL' && <p className="muted-text">This button adds normal subscribers. To make someone an admin, use Channel settings → Admins.</p>}
        <label className="field"><span>Search users</span><input value={search} onChange={(e) => runSearch(e.target.value)} placeholder="Username or display name" /></label>
        {loading && <p className="muted-text">Searching...</p>}
        <div className="selected-strip">
          <span>{selected.length} selected</span>
          {selected.length > 0 && <button type="button" onClick={() => setSelected([])}>Clear</button>}
        </div>
        <h4>Contacts</h4>
        <div className="mini-list member-picker-list">
          {candidatesFromContacts.map(renderUserRow)}
          {!candidatesFromContacts.length && <p className="muted-text">No contacts available to add. Use search above.</p>}
        </div>
        {Boolean(search.trim()) && <>
          <h4>Search results</h4>
          <div className="mini-list member-picker-list">
            {visibleResults.map(renderUserRow)}
            {!visibleResults.length && !loading && <p className="muted-text">No additional users found.</p>}
          </div>
        </>}
        <div className="member-modal-actions">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} disabled={!selected.length || saving}><UserPlus size={16} /> {saving ? 'Adding...' : `Add ${selected.length || ''}`}</Button>
        </div>
      </div>
    </Modal>
  );
}

export default function MessengerPage() {
  const { user, setUser, logout } = useAuth();
  const { socket } = useSocket();
  const toast = useToast();
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [query, setQuery] = useState('');
  const [messageSearch, setMessageSearch] = useState('');
  const [archived, setArchived] = useState(false);
  const [error, setError] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [groupOpen, setGroupOpen] = useState(false);
  const [forwarding, setForwarding] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [typing, setTyping] = useState({});
  const [replyTo, setReplyTo] = useState(null);
  const [profileUser, setProfileUser] = useState(null);
  const [channelSettingsOpen, setChannelSettingsOpen] = useState(false);
  const [addMembersOpen, setAddMembersOpen] = useState(false);
  const messageEnd = useRef(null);

  const otherUser = useMemo(() => {
    if (!activeChat || activeChat.type !== 'PRIVATE') return null;
    return activeChat.members.find((m) => m.user.id !== user.id)?.user || null;
  }, [activeChat, user]);

  const officialUser = useMemo(() => activeChat?.members?.find((m) => m.user?.isSystem)?.user || null, [activeChat]);
  const headerProfileUser = otherUser || officialUser;
  const canSend = !activeChat?.isDeleted && (!activeChat || activeChat.type !== 'CHANNEL' || ['OWNER', 'ADMIN'].includes(activeChat.currentMember?.role) || activeChat.currentMember?.canPostMessages);
  const canInviteMembers = !activeChat?.isDeleted && ['GROUP', 'CHANNEL'].includes(activeChat?.type) && (['OWNER', 'ADMIN'].includes(activeChat.currentMember?.role) || activeChat.currentMember?.canInviteUsers);

  const loadChats = async () => {
    const data = await chatApi.list(archived);
    setChats(data.chats);
    if (activeChat) {
      const updated = data.chats.find((c) => c.id === activeChat.id);
      if (updated) setActiveChat(updated);
    }
  };

  useEffect(() => { loadChats().catch((err) => setError(err.message)); }, [archived]);

  useEffect(() => {
    if (!activeChat) return;
    chatApi.messages(activeChat.id, messageSearch).then((d) => {
      setMessages(d.messages);
      const last = d.messages[d.messages.length - 1];
      if (last) chatApi.markRead(last.id).catch(() => {});
    }).catch((err) => setError(err.message));
    socket?.emit('chat:join', { chatId: activeChat.id });
    return () => socket?.emit('chat:leave', { chatId: activeChat.id });
  }, [activeChat?.id, messageSearch, socket]);

  useEffect(() => { messageEnd.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  useEffect(() => {
    if (!socket) return;
    const onNew = (message) => {
      if (message.chatId === activeChat?.id && !messageSearch) {
        setMessages((prev) => prev.some((m) => m.id === message.id) ? prev : [...prev, message]);
        chatApi.markRead(message.id).catch(() => {});
      }
      loadChats().catch(() => {});
    };
    const onUpdated = (message) => setMessages((prev) => prev.map((m) => m.id === message.id ? message : m));
    const onDeleted = ({ messageId, scope, message }) => {
      if (scope === 'everyone') setMessages((prev) => prev.map((m) => m.id === messageId ? message : m));
      else setMessages((prev) => prev.filter((m) => m.id !== messageId));
    };
    const onReaction = ({ messageId, reactions }) => setMessages((prev) => prev.map((m) => m.id === messageId ? { ...m, reactions } : m));
    const onTyping = ({ chatId, userId, displayName, typing: isTyping }) => {
      if (chatId !== activeChat?.id || userId === user.id) return;
      setTyping((prev) => ({ ...prev, [userId]: isTyping ? displayName : null }));
    };
    const onChatUpdated = (chat) => {
      setChats((prev) => [chat, ...prev.filter((c) => c.id !== chat.id)].sort((a, b) => Number(b.currentMember?.isPinned) - Number(a.currentMember?.isPinned) || new Date(b.updatedAt) - new Date(a.updatedAt)));
      setActiveChat((current) => current?.id === chat.id ? chat : current);
    };
    const onChatDeleted = ({ chatId }) => {
      setChats((prev) => prev.filter((c) => c.id !== chatId));
      setActiveChat((current) => current?.id === chatId ? null : current);
    };
    const onPresence = () => loadChats().catch(() => {});
    const onUserUpdated = (nextUser) => { setUser(nextUser); toast?.push(nextUser.isAdmin ? 'Admin mode enabled' : 'Profile updated', 'success'); };
    const onBanned = ({ reason }) => { toast?.push(`Account banned: ${reason}`, 'error'); logout(); };
    const onError = (payload) => { setError(payload.message); toast?.push(payload.message, 'error'); };
    socket.on('message:new', onNew);
    socket.on('message:updated', onUpdated);
    socket.on('message:deleted', onDeleted);
    socket.on('reaction:updated', onReaction);
    socket.on('typing:update', onTyping);
    socket.on('chat:updated', onChatUpdated);
    socket.on('chat:deleted', onChatDeleted);
    socket.on('presence:online', onPresence);
    socket.on('presence:offline', onPresence);
    socket.on('user:updated', onUserUpdated);
    socket.on('user:banned', onBanned);
    socket.on('error', onError);
    return () => {
      socket.off('message:new', onNew);
      socket.off('message:updated', onUpdated);
      socket.off('message:deleted', onDeleted);
      socket.off('reaction:updated', onReaction);
      socket.off('typing:update', onTyping);
      socket.off('chat:updated', onChatUpdated);
      socket.off('chat:deleted', onChatDeleted);
      socket.off('presence:online', onPresence);
      socket.off('presence:offline', onPresence);
      socket.off('user:updated', onUserUpdated);
      socket.off('user:banned', onBanned);
      socket.off('error', onError);
    };
  }, [socket, activeChat?.id, user.id, messageSearch, setUser, logout]);

  const selectChat = (chat) => {
    setActiveChat(chat);
    setReplyTo(null);
    setMessageSearch('');
    setSidebarOpen(false);
    setError('');
  };

  const startPrivate = async (target) => {
    if (!target || target.id === user.id || target.isSystem) return;
    const data = await chatApi.private(target.id);
    await loadChats();
    setActiveChat(data.chat);
    setSearchOpen(false);
    setProfileUser(null);
    setSidebarOpen(false);
  };

  const sendMessage = (payload) => {
    if (!activeChat) return;
    if (socket) {
      socket.emit('message:send', { chatId: activeChat.id, ...payload }, (ack) => {
        if (!ack?.ok) setError(ack?.message || 'Could not send message');
      });
    } else {
      chatApi.send(activeChat.id, payload).then((d) => {
        setMessages((prev) => [...prev, d.message, ...(d.systemMessages || [])]);
        if (d.user) setUser(d.user);
      }).catch((err) => setError(err.message));
    }
  };

  const emitTyping = (value) => {
    if (!socket || !activeChat) return;
    socket.emit(value ? 'typing:start' : 'typing:stop', { chatId: activeChat.id });
  };

  const updateMemberPrefs = async (data) => {
    if (!activeChat) return;
    const res = await chatApi.update(activeChat.id, data);
    setActiveChat(res.chat);
    loadChats().catch(() => {});
  };

  const handleReact = (message, reaction) => socket?.emit('reaction:add', { messageId: message.id, reaction });
  const handleEdit = (message, content) => socket?.emit('message:edit', { messageId: message.id, content });
  const handleDelete = (message, scope) => socket?.emit('message:delete', { messageId: message.id, scope });
  const handlePin = async (message, pinned) => {
    const data = await chatApi.pinMessage(message.id, pinned);
    setMessages((prev) => prev.map((m) => m.id === message.id ? data.message : m));
  };

  const sendForward = async (chat) => {
    if (!forwarding) return;
    const attachments = (forwarding.attachments || []).map((a) => ({ ...a }));
    await chatApi.send(chat.id, { type: forwarding.type, content: forwarding.deletedForEveryone ? '' : forwarding.content, attachments, forwardedFromId: forwarding.id });
    toast?.push(`Forwarded to ${chat.title}`, 'success');
    setForwarding(null);
    loadChats().catch(() => {});
  };

  return (
    <main className="messenger-shell">
      <div className="topbar">
        <Button variant="ghost" size="icon" className="mobile-only" onClick={() => setSidebarOpen(true)}><Menu size={19} /></Button>
        <Logo compact />
        <div className="topbar-actions">
          <LanguageSelect compact />
          {user?.isAdmin && <Link to="/admin"><Button variant="soft"><ShieldCheck size={16} /> Admin</Button></Link>}
          <Button variant="soft" onClick={() => setSearchOpen(true)}><Search size={16} /> Find users</Button>
          <Link to="/settings"><Button variant="ghost" size="icon"><Settings size={18} /></Button></Link>
          <Button variant="ghost" size="icon" onClick={logout}><LogOut size={18} /></Button>
        </div>
      </div>

      <div className={`mobile-backdrop ${sidebarOpen ? 'show' : ''}`} onClick={() => setSidebarOpen(false)} />
      <div className={`sidebar-wrap ${sidebarOpen ? 'show' : ''}`}>
        <div className="mobile-sidebar-head"><Logo /><Button variant="ghost" size="icon" onClick={() => setSidebarOpen(false)}><X size={18} /></Button></div>
        <ChatList chats={chats} activeId={activeChat?.id} onSelect={selectChat} query={query} onQuery={setQuery} archived={archived} onArchived={setArchived} onNewGroup={() => setGroupOpen(true)} />
      </div>

      <section className="chat-pane">
        {!activeChat ? <EmptyChat /> : <>
          <header className="chat-header">
            <div className="row gap chat-title-wrap">
              <button className="avatar-button large" onClick={() => headerProfileUser && setProfileUser(headerProfileUser)} disabled={!headerProfileUser}><Avatar src={activeChat.avatarUrl} kind={activeChat.avatarKind} name={activeChat.title} online={otherUser?.online} /></button>
              <div><h2>{activeChat.title} {headerProfileUser && <VerifiedBadge user={headerProfileUser} />}</h2>{otherUser ? <OnlineStatus user={otherUser} /> : activeChat.type === 'CHANNEL' ? <span className="muted-text"><Megaphone size={13} /> channel</span> : activeChat.isOfficial ? <span className="muted-text"><ShieldCheck size={13} /> official service chat</span> : <span className="muted-text"><Users size={13} /> {activeChat.members.length} members</span>}</div>
            </div>
            <label className="search-box message-search"><Search size={15} /><input value={messageSearch} onChange={(e) => setMessageSearch(e.target.value)} placeholder="Search messages" /></label>
            <div className="row gap">
              <Button variant="ghost" size="icon" onClick={() => updateMemberPrefs({ pinned: !activeChat.currentMember?.isPinned })}><Pin size={17} /></Button>
              <Button variant="ghost" size="icon" onClick={() => updateMemberPrefs({ muted: !activeChat.currentMember?.isMuted })}>{activeChat.currentMember?.isMuted ? <BellOff size={17} /> : <Bell size={17} />}</Button>
              <Button variant="ghost" size="icon" onClick={() => updateMemberPrefs({ archived: !activeChat.currentMember?.isArchived })}><Archive size={17} /></Button>
              {canInviteMembers && <Button variant="ghost" size="icon" title="Add members" onClick={() => setAddMembersOpen(true)}><UserPlus size={17} /></Button>}
              {activeChat.type === 'CHANNEL' && ['OWNER', 'ADMIN'].includes(activeChat.currentMember?.role) && <Button variant="ghost" size="icon" title="Channel settings" onClick={() => setChannelSettingsOpen(true)}><Settings2 size={17} /></Button>}
            </div>
          </header>
          {error && <div className="alert error in-chat">{error}<button onClick={() => setError('')}>x</button></div>}
          <div className="messages-area">
            {!messages.length && <div className="empty-state small">No messages found. Send the first one or clear search.</div>}
            {messages.map((message) => <MessageBubble key={message.id} message={message} onReact={handleReact} onEdit={handleEdit} onDelete={handleDelete} onPin={handlePin} onReply={setReplyTo} onForward={setForwarding} onOpenProfile={(u) => u && setProfileUser(u)} />)}
            <TypingIndicator names={Object.values(typing).filter(Boolean)} />
            <div ref={messageEnd} />
          </div>
          {activeChat.isDeleted && <div className="alert error channel-note">Deleted: {activeChat.deletedReason || 'No reason provided'}</div>}
          {!canSend && !activeChat.isDeleted && <div className="muted-text channel-note">Only channel admins can post here.</div>}
          <MessageInput disabled={!activeChat || !canSend || activeChat.isDeleted} onSend={sendMessage} onTyping={emitTyping} replyTo={replyTo} onCancelReply={() => setReplyTo(null)} onError={(msg) => { setError(msg); toast?.push(msg, 'error'); }} />
        </>}
      </section>

      <Modal open={searchOpen} title="Find people" onClose={() => setSearchOpen(false)}><UserSearch onStartChat={startPrivate} /></Modal>
      <GroupModal open={groupOpen} onClose={() => setGroupOpen(false)} onCreated={(chat) => { setChats((prev) => [chat, ...prev]); setActiveChat(chat); }} />
      <ForwardModal open={Boolean(forwarding)} message={forwarding} chats={chats} onClose={() => setForwarding(null)} onForward={sendForward} />
      <ChannelSettingsModal open={channelSettingsOpen} chat={activeChat} onClose={() => setChannelSettingsOpen(false)} onUpdated={(chat) => { setActiveChat(chat); setChats((prev) => [chat, ...prev.filter((c) => c.id !== chat.id)]); }} />
      <AddMembersModal open={addMembersOpen} chat={activeChat} viewerId={user.id} onClose={() => setAddMembersOpen(false)} onUpdated={(chat) => { setActiveChat(chat); setChats((prev) => [chat, ...prev.filter((c) => c.id !== chat.id)]); }} />
      <Modal open={Boolean(profileUser)} title="Profile" onClose={() => setProfileUser(null)}><UserProfileCard user={profileUser} onStartChat={startPrivate} /></Modal>
      <button className="floating-plus" onClick={() => setSearchOpen(true)}><Plus size={22} /></button>
    </main>
  );
}
