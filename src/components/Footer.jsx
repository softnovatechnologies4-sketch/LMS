import { Link } from 'react-router-dom';
import { useLang } from '../i18n/LangContext.jsx';
import Brand from './Brand.jsx';
import Icon from './Icon.jsx';
import SocialLinks from './SocialLinks.jsx';

export default function Footer() {
  const { t } = useLang();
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
            <Link to="/courses">{t('Programming')}</Link>
            <Link to="/courses">{t('AI & Data Science')}</Link>
            <Link to="/courses">{t('Design')}</Link>
            <Link to="/courses">{t('Business')}</Link>
          </div>
          <div>
            <h3>{t('Get in touch')}</h3>
            <a href="mailto:support@deliciouslyinteractive.com"><Icon name="mail" />support@deliciouslyinteractive.com</a>
            <a href="tel:+94771234567"><Icon name="phone" />+94 77 123 4567</a>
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
