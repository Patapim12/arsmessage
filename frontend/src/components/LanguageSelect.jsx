import { Languages } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function LanguageSelect({ compact = false }) {
  const { language, languages, setLanguage } = useLanguage();
  return (
    <label className={`language-select ${compact ? 'compact' : ''}`} title="Language">
      <Languages size={16} />
      <select value={language} onChange={(e) => setLanguage(e.target.value)}>
        {Object.entries(languages).map(([code, item]) => <option key={code} value={code}>{compact ? code.toUpperCase() : item.name}</option>)}
      </select>
    </label>
  );
}
