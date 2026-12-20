import { Link, useNavigate } from 'react-router-dom';
import HeroSlider from '../components/HeroSlider.jsx';
import Icon from '../components/Icon.jsx';
import WhatsAppButton from '../components/WhatsAppButton.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useLang } from '../i18n/LangContext.jsx';
import { smallImage } from '../lib/cloudinary.js';

const perks = [
  { icon: 'check', title: 'Secure access', text: 'Your data is safe with us' },
  { icon: 'playCircle', title: 'High-quality videos', text: 'Short, clear lessons' },
  { icon: 'bolt', title: 'Learn anytime', text: 'From anywhere, any device' },
  { icon: 'bars', title: 'Track progress', text: 'See how far you have come' },
];

// Home page: slideshow (platform, certificate, support), mission and vision, the Fiverr and
// Trading courses, perks and a join banner. Every stock photo here is used only on this page.
// Headings with a green highlighted part are written out for each language, because
// the highlighted words sit in a different place in Sinhala.
export default function Home() {
  const navigate = useNavigate();
  const { t, lang } = useLang();
  const { categories } = useApp();
  const si = lang === 'si';

  // The Fiverr and Trading sections open their category page (Admin -> Categories) and show its
  // picture once the admin has added one.
  const track = (word, photo) => {
    const category = categories.find((c) => c.name.toLowerCase().includes(word));
    return {
      to: category ? `/courses/${category.id}` : '/courses',
      image: category?.image ? smallImage(category.image, 960) : `/img/${photo}`,
    };
  };
  const fiverr = track('fiverr', 'photo-study.webp');
  const trading = track('trad', 'slide-courses.webp');

  // Change the slides here: image is a file in public/img.
  const slides = [
    {
      image: 'photo-code.webp',
      eyebrow: t('Online learning platform'),
      title: si ? <>ඉගෙන ගන්න. උපයන්න. <em>දියුණු වන්න.</em></> : <>Learn. Earn. <em>Grow.</em></>,
      text: t('Start your journey into the world of Freelancing and Trading. Learn from complete beginner level through easy-to-follow video lessons and practical guidance.'),
      actions: (
        <>
          <button className="s-btn s-btn--primary" onClick={() => navigate('/courses')}>{t('Explore courses')} <Icon name="arrow" /></button>
          <Link className="s-btn s-btn--ghost" to="/register">{t('Start learning')}</Link>
        </>
      ),
    },
    {
      image: 'photo-library.webp',
      eyebrow: t('Course completion'),
      title: si ? <>පාඨමාලාව අවසන් කරන්න. <em>සහතිකය ලබාගන්න.</em></> : <>Complete your course. <em>Earn your certificate.</em></>,
      text: t('Finish your learning journey and receive a course completion certificate to showcase your knowledge and achievements.'),
      actions: <Link className="s-btn s-btn--primary" to="/register">{t('Start learning')} <Icon name="arrow" /></Link>,
    },
    {
      image: 'photo-desk.webp',
      eyebrow: t('Student support'),
      title: si ? <>ඔබේ සාර්ථකත්වයට <em>අපි උදව් කරන්නම්.</em></> : <>We're here to help <em>you succeed.</em></>,
      text: t('Need help with your course or learning platform? Our support team is ready to assist you whenever you need guidance.'),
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
              <p>{t('To provide affordable, practical, and beginner-friendly online education that helps everyone develop valuable digital skills and financial knowledge.')}</p>
            </div>
          </article>
          <article>
            <span className="h-mv__icon"><Icon name="eye" /></span>
            <div>
              <h2>{t('Our vision')}</h2>
              <p>{t('To create a community of skilled, confident, and independent learners who can explore new opportunities in the digital world.')}</p>
            </div>
          </article>
        </section>
      </div>

      <section className="h-why h-tracks">
        <div className="s-wrap h-why__grid">
          <div className="s-reveal">
            <span className="s-eyebrow">{t('Fiverr freelancing course')}</span>
            <h2>{si ? <>ඔබේ කුසලතා <em>ඔන්ලයින් ආදායමක්</em> බවට පත් කරන්න.</> : <>Turn your skills into <em>online income.</em></>}</h2>
            <p>{t('Discover how to start freelancing on Fiverr from absolute zero. Learn how to create your account, build attractive gigs, find clients, deliver quality work, and grow your online freelancing career.')}</p>
            <Link className="s-btn s-btn--primary" to={fiverr.to}>{t('Explore Fiverr course')} <Icon name="arrow" /></Link>
          </div>
          <div className="h-why__photo s-reveal">
            <img src={fiverr.image} alt="" loading="lazy" />
          </div>
        </div>

        <div className="s-wrap h-why__grid h-why__grid--flip">
          <div className="s-reveal">
            <span className="s-eyebrow">{t('Trading education')}</span>
            <h2>{si ? <>වෙළඳපොළ තේරුම් ගන්න. <em>දැනුමෙන් ට්‍රේඩ් කරන්න.</em></> : <>Understand the market. <em>Trade with knowledge.</em></>}</h2>
            <p>{t('Learn trading from the ground up. Understand market fundamentals, chart analysis, technical indicators, risk management, and trading strategies through step-by-step video lessons.')}</p>
            <Link className="s-btn s-btn--primary" to={trading.to}>{t('Explore Trading course')} <Icon name="arrow" /></Link>
          </div>
          <div className="h-why__photo s-reveal">
            <img src={trading.image} alt="" loading="lazy" />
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
            <h2>{si ? <>ඔබේ ගමන <em>මෙතැනින් අරඹන්න!</em></> : <>Your journey <em>starts here!</em></>}</h2>
            <p>{t('Take the first step towards learning new skills and discovering new opportunities. Join Everything Practically and start learning Fiverr and Trading from zero.')}</p>
            <Link className="s-btn s-btn--primary" to="/register">{t('Get started')} <Icon name="arrow" /></Link>
          </div>
        </section>
      </div>
      <WhatsAppButton />
    </main>
  );
}
