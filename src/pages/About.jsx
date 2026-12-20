import { Link, useNavigate } from 'react-router-dom';
import CtaBand from '../components/CtaBand.jsx';
import Icon from '../components/Icon.jsx';
import Stats from '../components/Stats.jsx';
import { useLang } from '../i18n/LangContext.jsx';

const reasons = [
  ['Beginner-friendly lessons', 'Start from absolute zero with no previous experience required.'],
  ['Step-by-step video classes', 'Easy-to-understand lessons that guide you through every stage.'],
  ['Practical knowledge', 'Learn useful skills with real-world examples and demonstrations.'],
  ['Learn anytime, anywhere', 'Access your courses whenever it is convenient for you.'],
  ['Lifetime learning access', 'Revisit your available course lessons whenever you need.'],
];

// About page: editorial layout with a full-width photo.
export default function About() {
  const navigate = useNavigate();
  const { t, lang } = useLang();
  const si = lang === 'si';
  return (
    <main className="s-main">
      <section className="a-hero">
        <img src="/img/photo-students.webp" alt="Students learning together around a laptop" />
        <div className="s-wrap a-hero__text">
          <span className="s-eyebrow s-eyebrow--dark">{t('About Everything Practically')}</span>
          <h1>{si ? <>ප්‍රායෝගික කුසලතා ඉගෙන ගන්න. <em>ඔබේ අනාගතය ගොඩනගන්න.</em></> : <>Learn practical skills. <em>Build your future.</em></>}</h1>
          <p>{t('Everything Practically is an online learning platform designed to make digital skills and financial education accessible to everyone.')}</p>
        </div>
      </section>

      <section className="a-intro">
        <div className="s-wrap">
          <p className="s-reveal">
            {si
              ? <>අපි <b>Fiverr ෆ්‍රීලාන්සිං සහ ට්‍රේඩිං</b> පිළිබඳ ආරම්භකයින්ට ගැළපෙන වීඩියෝ පාඨමාලා සපයමින්, ඉගෙනුම්කරුවන්ට පියවරෙන් පියවර ප්‍රායෝගික දැනුම ලබා ගැනීමට උදව් කරමු.</>
              : <>We provide beginner-friendly video courses in <b>Fiverr freelancing and trading</b>, helping learners develop practical knowledge step by step.</>}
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
            <span className="s-eyebrow">{t('Why choose us?')}</span>
            <h2>{t('Everything you need to start learning.')}</h2>
            <p>{t('We make online learning simple, practical, and accessible for everyone.')}</p>
            <ul className="s-checks">
              {reasons.map(([title, text]) => <li key={title}><Icon name="check" /><span><b>{t(title)}</b> – {t(text)}</span></li>)}
            </ul>
            <button className="s-btn s-btn--dark" onClick={() => navigate('/courses')}>{t('Explore courses')} <Icon name="arrow" /></button>
          </div>
        </div>
      </section>

      <section className="a-values">
        <div className="s-wrap a-values__grid">
          <article className="s-reveal">
            <span className="a-num">01</span>
            <h2>{t('Our mission')}</h2>
            <p>{t('To provide affordable, practical, and beginner-friendly online education that helps everyone develop valuable digital skills and financial knowledge.')}</p>
          </article>
          <article className="s-reveal">
            <span className="a-num">02</span>
            <h2>{t('Our vision')}</h2>
            <p>{t('To create a community of skilled, confident, and independent learners who can explore new opportunities in the digital world.')}</p>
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
          title={t('Your journey starts here!')}
          actions={(
            <>
              <Link className="s-btn s-btn--primary" to="/register">{t('Get started')} <Icon name="arrow" /></Link>
              <button className="s-btn s-btn--ghost" onClick={() => navigate('/contact')}>{t('Talk to us')}</button>
            </>
          )}
        >
          {t('Take the first step towards learning new skills and discovering new opportunities. Join Everything Practically and start learning Fiverr and Trading from zero.')}
        </CtaBand>
      </div>
    </main>
  );
}
