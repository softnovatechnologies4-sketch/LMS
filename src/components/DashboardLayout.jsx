import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Brand from './Brand.jsx';
import Gradients from './Gradients.jsx';
import Icon from './Icon.jsx';

// Shared frame for both dashboards: sidebar, search bar, bell and profile.
// Pages read the search text with useOutletContext().
export default function DashboardLayout({ id, nav, card, background, placeholder, alertsPath, alertCount, profile, searchPaths, searchHome }) {
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [alertsSeen, setAlertsSeen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const onSearch = (text) => {
    setQuery(text);
    if (text && !searchPaths.includes(pathname)) navigate(searchHome);
  };
  const onNavigate = (path) => {
    setQuery('');
    setMenuOpen(false);
    if (path === alertsPath) setAlertsSeen(true);
  };
  const badge = !alertsSeen && <span className="bdg">{alertCount}</span>;

  return (
    <div id="app">
      <Gradients />
      <div className="db" id={id}>
        <aside className={`side ${menuOpen ? 'open' : ''}`}>
          <div className="st">
            <Brand />
            <button className="burger" aria-label="Menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><Icon name="menu" /></button>
            <nav className="mn" aria-label="Dashboard">
              {nav.map(({ to, icon, label }) => (
                <NavLink key={to} to={to} end className={({ isActive }) => (isActive ? 'on' : '')} onClick={() => onNavigate(to)}>
                  <Icon name={icon} />{label}{to === alertsPath && badge}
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
              <input type="search" placeholder={placeholder} aria-label="Search" value={query} onChange={(e) => onSearch(e.target.value)} />
            </label>
            <Link className="bell" to={alertsPath} aria-label="Notifications" onClick={() => onNavigate(alertsPath)}><Icon name="bell" />{badge}</Link>
            {profile}
          </div>
          <div><Outlet context={{ query }} /></div>
        </main>
      </div>
    </div>
  );
}
