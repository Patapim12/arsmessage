import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import Button from './Button.jsx';

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return <Button variant="soft" size="sm" onClick={toggleTheme}>{theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />} {theme === 'dark' ? 'Light' : 'Dark'}</Button>;
}
