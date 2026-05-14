import { Archive, Plus, Search } from 'lucide-react';
import Button from './Button.jsx';
import ChatItem from './ChatItem.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function ChatList({ chats, activeId, onSelect, query, onQuery, archived, onArchived, onNewGroup }) {
  const { t } = useLanguage();
  const filtered = chats.filter((chat) => chat.title.toLowerCase().includes((query || '').toLowerCase()));
  return (
    <aside className="sidebar">
      <div className="sidebar-tools">
        <label className="search-box"><Search size={17} /><input value={query} onChange={(e) => onQuery(e.target.value)} placeholder={t('searchChats')} /></label>
        <Button variant={archived ? 'primary' : 'soft'} size="icon" onClick={() => onArchived(!archived)} title={t('archived')}><Archive size={18} /></Button>
      </div>
      <Button variant="soft" className="new-group" onClick={onNewGroup}><Plus size={17} /> {t('newGroup')}</Button>
      <div className="chat-list">
        {filtered.map((chat) => <ChatItem key={chat.id} chat={chat} active={chat.id === activeId} onClick={() => onSelect(chat)} />)}
        {!filtered.length && <div className="empty-mini">{t('noChatsFound')}</div>}
      </div>
    </aside>
  );
}
