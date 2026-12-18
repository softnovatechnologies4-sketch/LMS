import { Link } from 'react-router-dom';
import Brand from './Brand.jsx';
import Icon from './Icon.jsx';
import SocialLinks from './SocialLinks.jsx';

function Waves() {
  return (
    <svg className="wv" viewBox="0 0 512 66" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="w1" x1="0" x2="1"><stop stopColor="#2a1c9c" /><stop offset="1" stopColor="#2a1c9c" stopOpacity="0" /></linearGradient>
        <linearGradient id="w2" x1="0" x2="1"><stop stopColor="#2a1cab" stopOpacity=".2" /><stop offset=".4" stopColor="#4326d8" /><stop offset="1" stopColor="#2b1db0" /></linearGradient>
        <linearGradient id="w3" x1="1" y1="0" x2="0" y2="1"><stop stopColor="#3422bd" /><stop offset=".6" stopColor="#3422bd" stopOpacity="0" /></linearGradient>
      </defs>
      <path d="M0 19C40 4 70 22 110 40S190 62 220 66H0z" fill="url(#w1)" />
      <path d="M400 66C430 50 470 30 512 0V66z" fill="url(#w3)" />
      <path d="M240 66C280 46 310 30 345 34S400 52 440 46 490 36 512 38V66z" fill="url(#w2)" />
    </svg>
  );
}

export default function Footer() {
  return (
    <footer className="foot">
      <Waves />
      <div className="in">
        <div className="fg">
          <div><Brand tagline="Learn. Watch. Grow." /></div>
          <div className="ql">
            <h3>Quick Links</h3>
            <Link to="/home">Home</Link>
            <Link to="/courses">Courses</Link>
            <Link to="/about">About</Link>
            <Link to="/contact">Contact</Link>
          </div>
          <div><h3>Follow Us</h3><SocialLinks /></div>
          <div className="ci">
            <h3>Contact Info</h3>
            <a href="mailto:support@deliciouslyinteractive.com"><Icon name="mail" />support@deliciouslyinteractive.com</a>
            <Link to="/contact"><Icon name="pin" />Colombo, Sri Lanka</Link>
          </div>
        </div>
        <div className="cp">
          <span>© 2026 Deliciously Interactive. All rights reserved.</span>
          <span>Powered by Innovation <Icon name="heart" /></span>
        </div>
      </div>
    </footer>
  );
}
