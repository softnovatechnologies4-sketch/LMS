import { startTransition, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Brand from './Brand.jsx';
import Gradients from './Gradients.jsx';
import { useLang } from '../i18n/LangContext.jsx';
import Icon from './Icon.jsx';
import LangToggle from './LangToggle.jsx';
import ThemeToggle from './ThemeToggle.jsx';

// Shared frame for both dashboards: sidebar, search bar, bell and profile.
// Pages read the search text with useOutletContext(). langSwitch adds the English / Sinhala button.
export default function DashboardLayout({ id, nav, card, background, placeholder, alertsPath, alertCount, profile, searchPaths, searchHome, langSwitch, onLogout }) {
  const { t } = useLang();
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [alertsSeen, setAlertsSeen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const onSearch = (text) => {
    setQuery(text);
    if (text && !searchPaths.includes(pathname)) navigate(searchHome);
  };
  const onNavigate = (path, icon) => {
    // Same transition as the page change, so the dashboard never sees a signed-out state first.
    if (icon === 'logout' && onLogout) startTransition(onLogout);
    setQuery('');
    setMenuOpen(false);
    if (path === alertsPath) setAlertsSeen(true);
  };
  const badge = !alertsSeen && alertCount > 0 && <span className="bdg">{alertCount}</span>;

  return (
    <div id="app">
      <Gradients />
      <div className="db" id={id}>
        <aside className={`side ${menuOpen ? 'open' : ''}`}>
          <div className="st">
            <Brand />
            <button className="burger" aria-label={t('Menu')} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><Icon name="menu" /></button>
            <nav className="mn" aria-label="Dashboard">
              {nav.map(({ to, icon, label }) => (
                <NavLink key={to} to={to} end className={({ isActive }) => (isActive ? 'on' : '')} onClick={() => onNavigate(to, icon)}>
                  <Icon name={icon} />{t(label)}{to === alertsPath && badge}
                </NavLink>
              ))}
            </nav>
            {card}
          </div>
        </aside>
        <main className="main">
          {background}
          <div className="tb">
            <label className="sbox">
              <Icon name="search" />
              <input type="search" placeholder={t(placeholder)} aria-label={t('Search')} value={query} onChange={(e) => onSearch(e.target.value)} />
            </label>
            {langSwitch && <LangToggle className="lang-btn--db" />}
            <ThemeToggle className="bell theme-btn--db" />
            <Link className="bell" to={alertsPath} aria-label={t('Notifications')} onClick={() => onNavigate(alertsPath)}><Icon name="bell" />{badge}</Link>
            {profile}
          </div>
          <div><Outlet context={{ query }} /></div>
        </main>
      </div>
    </div>
  );
}
