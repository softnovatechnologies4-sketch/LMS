import { Link, useNavigate } from 'react-router-dom';
import HeroSlider from '../components/HeroSlider.jsx';
import Icon from '../components/Icon.jsx';
import WhatsAppButton from '../components/WhatsAppButton.jsx';
import { useLang } from '../i18n/LangContext.jsx';

const perks = [
  { icon: 'check', title: 'Secure access', text: 'Your data is safe with us' },
  { icon: 'playCircle', title: 'High-quality videos', text: 'Short, clear lessons' },
  { icon: 'bolt', title: 'Learn anytime', text: 'From anywhere, any device' },
  { icon: 'bars', title: 'Track progress', text: 'See how far you have come' },
];

// Home page: slideshow, mission and vision, why choose us, perks and a join banner.
// Every photo here is used only on this page.
// Headings with a green highlighted part are written out for each language, because
// the highlighted words sit in a different place in Sinhala.
export default function Home() {
  const navigate = useNavigate();
  const { t, lang } = useLang();
  const si = lang === 'si';
  const toWhy = () => document.getElementById('why').scrollIntoView({ behavior: 'smooth' });

  // Change the slides here: image is a file in public/img.
  const slides = [
    {
      image: 'photo-code.webp',
      eyebrow: t('Video courses'),
      title: si ? <>ඉගෙන ගන්න. දියුණු වන්න. <em>ජය ගන්න.</em></> : <>Learn. Grow. <em>Achieve.</em></>,
      text: t('Short, clear video lessons in programming, AI, design and business.'),
      actions: (
        <>
          <button className="s-btn s-btn--primary" onClick={() => navigate('/courses')}>{t('Explore courses')} <Icon name="arrow" /></button>
          <button className="s-btn s-btn--ghost" onClick={toWhy}>{t('Learn more')}</button>
        </>
      ),
    },
    {
      image: 'photo-library.webp',
      eyebrow: t('Certificates'),
      title: si ? <>පාඨමාලාවක් අවසන් කර <em>සහතිකයක් ලබාගන්න</em></> : <>Finish a course, <em>earn a certificate</em></>,
      text: t('Add it to your CV and LinkedIn profile.'),
      actions: <Link className="s-btn s-btn--primary" to="/register">{t('Start learning')} <Icon name="arrow" /></Link>,
    },
    {
      image: 'photo-desk.webp',
      eyebrow: t('Support'),
      title: si ? <>ඔබට අවශ්‍ය ඕනෑම වෙලාවක <em>උදව් ලබාගන්න</em></> : <>Help whenever <em>you need it</em></>,
      text: t('Questions about a course or your account? Just ask.'),
      actions: <button className="s-btn s-btn--primary" onClick={() => navigate('/contact')}>{t('Contact us')} <Icon name="arrow" /></button>,
    },
  ];

  return (
    <main className="s-main h-home">
      <HeroSlider slides={slides} />

      <div className="s-wrap">
        <section className="h-mv s-reveal" aria-label={t('Mission and vision')}>
          <article>
            <span className="h-mv__icon"><Icon name="target" /></span>
            <div>
              <h2>{t('Our mission')}</h2>
              <p>{t('To empower learners with innovative and interactive learning experiences that inspire personal and professional growth.')}</p>
            </div>
          </article>
          <article>
            <span className="h-mv__icon"><Icon name="eye" /></span>
            <div>
              <h2>{t('Our vision')}</h2>
              <p>{t('To build a global learning community where knowledge has no boundaries.')}</p>
            </div>
          </article>
        </section>
      </div>

      <section className="h-why" id="why">
        <div className="s-wrap h-why__grid">
          <div className="s-reveal">
            <span className="s-eyebrow">{t('Why choose us?')}</span>
            <h2>{si ? <>ඔබේ <em>ඉගෙනුම් ගමනට</em> ගැළපෙනම වේදිකාව</> : <>The perfect platform for your <em>learning journey</em></>}</h2>
            <p>{t('We combine modern technology with engaging content to deliver a seamless and secure learning experience.')}</p>
            <Link className="s-btn s-btn--primary" to="/about">{t('Learn more')} <Icon name="arrow" /></Link>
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
                <h3>{t(p.title)}</h3>
                <p>{t(p.text)}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="s-wrap">
        <section className="h-join s-reveal">
          <img src="/img/photo-graduates.webp" alt="Graduates throwing their caps in the air" />
          <div>
            <h2>
              {si
                ? <>දහස් ගණනක් ඉගෙනුම්කරුවන් සමඟ එක්වී, ඔබේ <em>ඉගෙනුම් ගමනේ</em> ඊළඟ පියවර තබන්න</>
                : <>Join thousands of learners and take the next step in your <em>learning journey</em></>}
            </h2>
            <Link className="s-btn s-btn--primary" to="/register">{t('Get started')} <Icon name="arrow" /></Link>
          </div>
        </section>
      </div>
      <WhatsAppButton />
    </main>
  );
}
