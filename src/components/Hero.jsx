import { NavLink, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import Brand from './Brand.jsx';
import Icon from './Icon.jsx';
import { LoginModal } from './modals.jsx';

const links = [['/home', 'Home'], ['/courses', 'Courses'], ['/about', 'About'], ['/contact', 'Contact']];

function Header() {
  const navigate = useNavigate();
  const { openModal } = useApp();
  return (
    <div className="top">
      <Brand />
      <nav className="nav" aria-label="Main">
        {links.map(([to, label]) => (
          <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'on' : '')}>{label}</NavLink>
        ))}
      </nav>
      <button className="sr" aria-label="Search courses" onClick={() => navigate('/courses', { state: { focusSearch: Date.now() } })}>
        <Icon name="search" />
      </button>
      <button className="btn" onClick={() => openModal(<LoginModal />)}>Login</button>
    </div>
  );
}

// art: "about" | "courses" | "contact" picks the background picture (see styles/*.css)
export default function Hero({ art, pill, title, children, button, onButton }) {
  return (
    <section className={`hero h-${art}`}>
      <div className="in">
        <Header />
        <div className="tx">
          <span className="pill">{pill}</span>
          <h1>{title}</h1>
          <p>{children}</p>
          <button className="btn" onClick={onButton}>{button} <Icon name="arrow" /></button>
        </div>
      </div>
    </section>
  );
}
