import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { useLang } from '../i18n/LangContext.jsx';
import LangToggle from './LangToggle.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import Brand from './Brand.jsx';
import Icon from './Icon.jsx';
import { LoginModal } from './modals.jsx';

const links = [['/home', 'Home'], ['/courses', 'Courses'], ['/about', 'About'], ['/contact', 'Contact']];

// White header that sticks to the top of every public page.
export default function SiteHeader() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { openModal, user, isAdmin, logout } = useApp();
  const { t } = useLang();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);
  const login = () => { setOpen(false); openModal(<LoginModal />); };
  const dashboard = isAdmin ? '/admin' : '/dashboard';

  return (
    <header className={`s-header${scrolled ? ' is-scrolled' : ''}${open ? ' is-open' : ''}`}>
      <div className="s-wrap s-header__bar">
        <Brand />
        <nav className="s-nav" aria-label="Main">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'is-active' : '')}>{t(label)}</NavLink>
          ))}
          {/* Phones: Login and Sign up live inside the menu */}
          <div className="s-nav__auth">
            {user ? (
              <>
                <button className="s-btn s-login" onClick={logout}><Icon name="logout" />{t('Logout')}</button>
                <Link className="s-btn s-btn--primary" to={dashboard}><Icon name="home" />{t(isAdmin ? 'Admin' : 'My dashboard')}</Link>
              </>
            ) : (
              <>
                <button className="s-btn s-login" onClick={login}><Icon name="login" />{t('Login')}</button>
                <Link className="s-btn s-btn--primary" to="/register"><Icon name="userPlus" />{t('Sign up')}</Link>
              </>
            )}
          </div>
        </nav>
        <div className="s-header__actions">
          <button className="s-icon-btn" aria-label={t('Search courses')} onClick={() => navigate('/courses', { state: { focusSearch: Date.now() } })}>
            <Icon name="search" />
          </button>
          <ThemeToggle className="s-icon-btn" />
          <LangToggle />
          {user ? (
            <>
              <button className="s-btn s-btn--sm s-login s-bar-auth" onClick={logout}><Icon name="logout" />{t('Logout')}</button>
              <Link className="s-btn s-btn--primary s-btn--sm s-bar-auth" to={dashboard}><Icon name="home" />{t(isAdmin ? 'Admin' : 'My dashboard')}</Link>
            </>
          ) : (
            <>
              <button className="s-btn s-btn--sm s-login s-bar-auth" onClick={login}><Icon name="login" />{t('Login')}</button>
              <Link className="s-btn s-btn--primary s-btn--sm s-bar-auth" to="/register"><Icon name="userPlus" />{t('Sign up')}</Link>
            </>
          )}
          <button className="s-icon-btn s-menu-btn" aria-label={t(open ? 'Close menu' : 'Open menu')} aria-expanded={open} onClick={() => setOpen(!open)}>
            <Icon name="menu" />
          </button>
        </div>
      </div>
    </header>
  );
}
