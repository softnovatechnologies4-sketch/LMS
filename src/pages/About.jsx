import { Link, useNavigate } from 'react-router-dom';
import CtaBand from '../components/CtaBand.jsx';
import Icon from '../components/Icon.jsx';
import Stats from '../components/Stats.jsx';

const reasons = [
  'Short, focused video lessons you can finish in a lunch break',
  'Courses for beginners all the way to advanced learners',
  'Progress tracking and certificates in your own dashboard',
  'Friendly support whenever you get stuck',
];

// About page: editorial layout with a full-width photo.
export default function About() {
  const navigate = useNavigate();
  return (
    <main className="s-main">
      <section className="a-hero">
        <img src="/img/photo-students.webp" alt="Students learning together around a laptop" />
        <div className="s-wrap a-hero__text">
          <span className="s-eyebrow s-eyebrow--dark">About us</span>
          <h1>Learning that feels <em>simple</em></h1>
          <p>We are passionate about making quality education accessible, engaging and interactive for everyone.</p>
        </div>
      </section>

      <section className="a-intro">
        <div className="s-wrap">
          <p className="s-reveal">
            Deliciously Interactive started with one idea: <b>good courses should be easy to start and easy to finish.</b> So we keep lessons short, clear and practical.
          </p>
        </div>
      </section>

      <section className="a-story">
        <div className="s-wrap a-story__grid">
          <div className="a-collage s-reveal">
            <img className="a-collage__main" src="/img/photo-team.webp" alt="A small team working on laptops" loading="lazy" />
            <img className="a-collage__small" src="/img/photo-pair.webp" alt="Two learners looking at code together" loading="lazy" />
          </div>
          <div className="s-reveal">
            <span className="s-eyebrow">Why choose us</span>
            <h2>The perfect platform for your learning journey</h2>
            <p>We combine modern technology with engaging content to deliver a seamless and secure learning experience.</p>
            <ul className="s-checks">
              {reasons.map((r) => <li key={r}><Icon name="check" />{r}</li>)}
            </ul>
            <button className="s-btn s-btn--dark" onClick={() => navigate('/courses')}>Explore courses <Icon name="arrow" /></button>
          </div>
        </div>
      </section>

      <section className="a-values">
        <div className="s-wrap a-values__grid">
          <article className="s-reveal">
            <span className="a-num">01</span>
            <h2>Our mission</h2>
            <p>To empower learners with innovative and interactive learning experiences that inspire personal and professional growth.</p>
          </article>
          <article className="s-reveal">
            <span className="a-num">02</span>
            <h2>Our vision</h2>
            <p>To build a global learning community where knowledge has no boundaries.</p>
          </article>
        </div>
      </section>

      <section className="a-numbers">
        <div className="s-wrap">
          <Stats />
        </div>
      </section>

      <div className="s-wrap s-cta-wrap">
        <CtaBand
          title="Take the next step in your learning journey"
          actions={(
            <>
              <Link className="s-btn s-btn--primary" to="/register">Get started <Icon name="arrow" /></Link>
              <button className="s-btn s-btn--ghost" onClick={() => navigate('/contact')}>Talk to us</button>
            </>
          )}
        >
          Join thousands of learners growing their skills with us.
        </CtaBand>
      </div>
    </main>
  );
}
