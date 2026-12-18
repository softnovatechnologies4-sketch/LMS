import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Features from '../components/Features.jsx';
import Hero from '../components/Hero.jsx';
import Icon from '../components/Icon.jsx';
import JoinBanner from '../components/JoinBanner.jsx';

function TargetIcon() {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <g stroke="url(#gv)" strokeWidth="5"><circle cx="22" cy="26" r="19" /><circle cx="22" cy="26" r="10.5" /></g>
      <circle cx="22" cy="26" r="4.5" fill="url(#gv)" />
      <path d="m22 26 16-16" stroke="#4a5cff" strokeWidth="3" />
      <path d="m35 12 1-7 6-5 1 5 5 1-5 6-7 1z" fill="#4a5cff" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M2 24C10 12 17 8.5 24 8.5S38 12 46 24C38 36 31 39.5 24 39.5S10 36 2 24z" fill="url(#gv)" />
      <circle cx="24" cy="24" r="9" fill="#f5f2fe" />
      <circle cx="24" cy="24" r="4.5" fill="#6a35f3" />
    </svg>
  );
}

export default function About() {
  const navigate = useNavigate();
  const features = useRef(null);
  return (
    <main className="pg">
      <Hero art="about" pill="About Our Platform" title={<>Learn. Grow. Achieve.<br />Deliciously <b>Interactive</b></>} button="Explore Courses" onButton={() => navigate('/courses')}>
        We are passionate about making quality education <br />accessible, engaging, and interactive for everyone.
      </Hero>
      <div className="in">
        <section className="mv">
          <div>
            <TargetIcon />
            <span><h2>Our Mission</h2><p>To empower learners with innovative and interactive learning experiences that inspire personal and professional growth.</p></span>
          </div>
          <div>
            <EyeIcon />
            <span><h2>Our Vision</h2><p>To build a global learning community where knowledge has no boundaries.</p></span>
          </div>
        </section>
        <section className="why">
          <span className="pill">Why Choose Us?</span>
          <h2>The Perfect Platform<br />for Your Learning Journey</h2>
          <p>We combine modern technology with engaging content <br />to deliver a seamless and secure learning experience.</p>
          <button className="btn" onClick={() => features.current.scrollIntoView({ block: 'center' })}>Learn More <Icon name="arrow" /></button>
        </section>
        <Features ref={features} />
        <JoinBanner />
      </div>
    </main>
  );
}
