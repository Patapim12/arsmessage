import { Link, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import Button from '../components/Button.jsx';
import UserSearch from '../components/UserSearch.jsx';
import { chatApi } from '../api/chats.js';

export default function UserSearchPage() {
  const navigate = useNavigate();
  const start = async (user) => { await chatApi.private(user.id); navigate('/app'); };
  return <main className="settings-page"><header><Logo /><Link to="/app"><Button variant="soft">Back to chats</Button></Link></header><h1>User search</h1><UserSearch onStartChat={start} /></main>;
}
