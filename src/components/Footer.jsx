import { Link } from 'react-router-dom';
import Brand from './Brand.jsx';
import Icon from './Icon.jsx';
import SocialLinks from './SocialLinks.jsx';

export default function Footer() {
  return (
    <footer className="s-footer">
      <div className="s-wrap">
        <div className="s-footer__grid">
          <div className="s-footer__brand">
            <Brand />
            <p>Curated video courses for every learner. Learn. Watch. Grow.</p>
            <SocialLinks />
          </div>
          <div>
            <h3>Explore</h3>
            <Link to="/home">Home</Link>
            <Link to="/courses">Courses</Link>
            <Link to="/about">About us</Link>
            <Link to="/contact">Contact</Link>
          </div>
          <div>
            <h3>Learning</h3>
            <Link to="/courses">Programming</Link>
            <Link to="/courses">AI &amp; Data Science</Link>
            <Link to="/courses">Design</Link>
            <Link to="/courses">Business</Link>
          </div>
          <div>
            <h3>Get in touch</h3>
            <a href="mailto:support@deliciouslyinteractive.com"><Icon name="mail" />support@deliciouslyinteractive.com</a>
            <a href="tel:+94771234567"><Icon name="phone" />+94 77 123 4567</a>
            <Link to="/contact"><Icon name="pin" />Colombo, Sri Lanka</Link>
          </div>
        </div>
        <div className="s-footer__bottom">
          <span>© 2026 Deliciously Interactive. All rights reserved.</span>
          <span>Powered by Innovation <Icon name="heart" /></span>
        </div>
      </div>
    </footer>
  );
}
