import { Link, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import Logo from '../components/Logo.jsx';
import Button from '../components/Button.jsx';
import ContactList from '../components/ContactList.jsx';
import UserSearch from '../components/UserSearch.jsx';
import { contactApi } from '../api/users.js';
import { chatApi } from '../api/chats.js';
import { useToast } from '../context/ToastContext.jsx';

export default function ContactsPage() {
  const [contacts, setContacts] = useState([]);
  const navigate = useNavigate();
  const toast = useToast();
  const load = () => contactApi.list().then((d) => setContacts(d.contacts));
  useEffect(() => { load(); }, []);
  const start = async (user) => { await chatApi.private(user.id); navigate('/app'); };
  return (
    <main className="settings-page">
      <header><Logo /><Link to="/app"><Button variant="soft">Back to chats</Button></Link></header>
      <h1>Contacts</h1>
      <ContactList contacts={contacts} onRemove={async (id) => { await contactApi.remove(id); toast?.push('Contact removed', 'info'); load(); }} onChat={start} />
      <h2>Find people</h2>
      <UserSearch onStartChat={start} />
    </main>
  );
}
