import { Link } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import ProfilePanel from '../components/ProfilePanel.jsx';
import Button from '../components/Button.jsx';

export default function ProfilePage() {
  return <main className="settings-page"><header><Logo /><Link to="/app"><Button variant="soft">Back to chats</Button></Link></header><h1>Profile</h1><ProfilePanel /></main>;
}
