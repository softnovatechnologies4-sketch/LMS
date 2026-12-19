import { useState } from 'react';
import { useLang } from '../i18n/LangContext.jsx';
import Icon from './Icon.jsx';

// Switches between light and dark mode. index.html sets the saved theme before the page draws.
export default function ThemeToggle({ className = '' }) {
  const { t } = useLang();
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light');
  const next = theme === 'dark' ? 'light' : 'dark';

  const toggle = () => {
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('ep-theme', next);
    } catch {
      /* private mode: the choice lasts until reload */
    }
    setTheme(next);
  };

  const label = t(next === 'dark' ? 'Dark mode' : 'Light mode');
  return (
    <button type="button" className={`theme-btn ${className}`} onClick={toggle} aria-label={label} title={label}>
      <Icon name={next === 'dark' ? 'moon' : 'sun'} />
    </button>
  );
}
