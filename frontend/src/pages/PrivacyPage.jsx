import { Link } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import PrivacySettingsForm from '../components/PrivacySettingsForm.jsx';
import Button from '../components/Button.jsx';

export default function PrivacyPage() {
  return <main className="settings-page"><header><Logo /><Link to="/settings"><Button variant="soft">Back</Button></Link></header><h1>Privacy settings</h1><PrivacySettingsForm /></main>;
}
