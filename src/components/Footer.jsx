import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { useLang } from '../i18n/LangContext.jsx';
import Brand from './Brand.jsx';
import Icon from './Icon.jsx';
import SocialLinks from './SocialLinks.jsx';

export default function Footer() {
  const { t } = useLang();
  const { categories } = useApp();
  return (
    <footer className="s-footer">
      <div className="s-wrap">
        <div className="s-footer__grid">
          <div className="s-footer__brand">
            <Brand />
            <p>{t('Curated video courses for every learner. Learn. Watch. Grow.')}</p>
            <SocialLinks />
          </div>
          <div>
            <h3>{t('Explore')}</h3>
            <Link to="/home">{t('Home')}</Link>
            <Link to="/courses">{t('Courses')}</Link>
            <Link to="/about">{t('About us')}</Link>
            <Link to="/contact">{t('Contact')}</Link>
          </div>
          <div>
            <h3>{t('Learning')}</h3>
            {/* The admin's categories (Admin -> Categories), each opening the filtered course list */}
            {categories.slice(0, 6).map((c) => (
              <Link key={c.id} to={`/courses?category=${encodeURIComponent(c.name)}`}>{t(c.name)}</Link>
            ))}
            <Link to="/courses">{t('All courses')}</Link>
          </div>
          <div>
            <h3>{t('Get in touch')}</h3>
            <a href="mailto:everythingpractically2024@gmail.com"><Icon name="mail" />everythingpractically2024@gmail.com</a>
            <a href="tel:+94721752918"><Icon name="phone" />072 175 2918</a>
            <a href="tel:+94781169557"><Icon name="phone" />078 116 9557</a>
            <Link to="/contact"><Icon name="pin" />{t('Colombo, Sri Lanka')}</Link>
          </div>
        </div>
        <div className="s-footer__bottom">
          <span>{t('© 2026 Everything Practically. All rights reserved.')}</span>
          <span>{t('Powered by Innovation')} <Icon name="heart" /></span>
        </div>
      </div>
    </footer>
  );
}
