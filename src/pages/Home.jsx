import { Link, useNavigate } from 'react-router-dom';
import HeroSlider from '../components/HeroSlider.jsx';
import Icon from '../components/Icon.jsx';

const perks = [
  { icon: 'check', title: 'Secure access', text: 'Your data is safe with us' },
  { icon: 'playCircle', title: 'High-quality videos', text: 'Short, clear lessons' },
  { icon: 'bolt', title: 'Learn anytime', text: 'From anywhere, any device' },
  { icon: 'bars', title: 'Track progress', text: 'See how far you have come' },
];

// Home page: slideshow, mission and vision, why choose us, perks and a join banner.
// Every photo here is used only on this page.
export default function Home() {
  const navigate = useNavigate();
  const toWhy = () => document.getElementById('why').scrollIntoView({ behavior: 'smooth' });

  // Change the slides here: image is a file in public/img.
  const slides = [
    {
      image: 'photo-code.webp',
      eyebrow: 'Video courses',
      title: <>Learn. Grow. <em>Achieve.</em></>,
      text: 'Short, clear video lessons in programming, AI, design and business.',
      actions: (
        <>
          <button className="s-btn s-btn--primary" onClick={() => navigate('/courses')}>Explore courses <Icon name="arrow" /></button>
          <button className="s-btn s-btn--ghost" onClick={toWhy}>Learn more</button>
        </>
      ),
    },
    {
      image: 'photo-library.webp',
      eyebrow: 'Certificates',
      title: <>Finish a course, <em>earn a certificate</em></>,
      text: 'Add it to your CV and LinkedIn profile.',
      actions: <Link className="s-btn s-btn--primary" to="/register">Start learning <Icon name="arrow" /></Link>,
    },
    {
      image: 'photo-desk.webp',
      eyebrow: 'Support',
      title: <>Help whenever <em>you need it</em></>,
      text: 'Questions about a course or your account? Just ask.',
      actions: <button className="s-btn s-btn--primary" onClick={() => navigate('/contact')}>Contact us <Icon name="arrow" /></button>,
    },
  ];

  return (
    <main className="s-main h-home">
      <HeroSlider slides={slides} />

      <div className="s-wrap">
        <section className="h-mv s-reveal" aria-label="Mission and vision">
          <article>
            <span className="h-mv__icon"><Icon name="target" /></span>
            <div>
              <h2>Our mission</h2>
              <p>To empower learners with innovative and interactive learning experiences that inspire personal and professional growth.</p>
            </div>
          </article>
          <article>
            <span className="h-mv__icon"><Icon name="eye" /></span>
            <div>
              <h2>Our vision</h2>
              <p>To build a global learning community where knowledge has no boundaries.</p>
            </div>
          </article>
        </section>
      </div>

      <section className="h-why" id="why">
        <div className="s-wrap h-why__grid">
          <div className="s-reveal">
            <span className="s-eyebrow">Why choose us?</span>
            <h2>The perfect platform for your <em>learning journey</em></h2>
            <p>We combine modern technology with engaging content to deliver a seamless and secure learning experience.</p>
            <Link className="s-btn s-btn--primary" to="/about">Learn more <Icon name="arrow" /></Link>
          </div>
          <div className="h-why__photo s-reveal">
            <img src="/img/photo-study.webp" alt="Open books and notes on a desk in front of a bookshelf" />
          </div>
        </div>

        <div className="s-wrap">
          <ul className="h-perks">
            {perks.map((p) => (
              <li className="s-reveal" key={p.title}>
                <span className="s-feature__icon"><Icon name={p.icon} /></span>
                <h3>{p.title}</h3>
                <p>{p.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="s-wrap">
        <section className="h-join s-reveal">
          <img src="/img/photo-graduates.webp" alt="Graduates throwing their caps in the air" />
          <div>
            <h2>Join thousands of learners and take the next step in your <em>learning journey</em></h2>
            <Link className="s-btn s-btn--primary" to="/register">Get started <Icon name="arrow" /></Link>
          </div>
        </section>
      </div>
    </main>
  );
}
