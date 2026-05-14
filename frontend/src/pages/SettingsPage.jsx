import { Link } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import SettingsPanel from '../components/SettingsPanel.jsx';
import Button from '../components/Button.jsx';

export default function SettingsPage() {
  return <main className="settings-page"><header><Logo /><Link to="/app"><Button variant="soft">Back to chats</Button></Link></header><h1>Settings</h1><SettingsPanel /></main>;
}
