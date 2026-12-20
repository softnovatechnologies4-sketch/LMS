import { useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import SocialLinks from '../components/SocialLinks.jsx';
import { FaqModal } from '../components/modals.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useLang } from '../i18n/LangContext.jsx';

const empty = { name: '', email: '', subject: '', message: '' };

function ContactForm({ nameInput }) {
  const { t } = useLang();
  const { sendMessage } = useApp();
  const [form, setForm] = useState(empty);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const field = (name) => ({
    name,
    required: true,
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
  });

  // Saved in Firestore; the admin reads it under Messages.
  const onSubmit = async (event) => {
    event.preventDefault();
    const clean = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]));
    setBusy(true);
    const ok = await sendMessage(clean);
    setBusy(false);
    if (!ok) return;
    setReply(t('Thanks, {name}. Your message was sent. We will reply to {email}.', { name: clean.name, email: clean.email }));
    setForm(empty);
  };

  return (
    <form className="s-form s-reveal" onSubmit={onSubmit}>
      <h2>{t('Send us a message')}</h2>
      <p>{t('Have a question or feedback? Fill out the form and we will get back to you.')}</p>
      <div className="s-form__row">
        <label className="s-input">
          <span>{t('Your name')}</span>
          <input ref={nameInput} {...field('name')} maxLength={100} placeholder={t('e.g. Kasun Perera')} autoComplete="name" />
        </label>
        <label className="s-input">
          <span>{t('Email address')}</span>
          <input type="email" {...field('email')} placeholder="you@example.com" autoComplete="email" />
        </label>
      </div>
      <label className="s-input">
        <span>{t('Subject')}</span>
        <select {...field('subject')}>
          <option value="">{t('Select a subject')}</option>
          {['General question', 'Course enquiry', 'Technical support', 'Feedback'].map((s) => <option key={s} value={s}>{t(s)}</option>)}
        </select>
        <Icon name="chevron" className="s-input__chev" />
      </label>
      <label className="s-input">
        <span>{t('Message')}</span>
        <textarea {...field('message')} placeholder={t('How can we help?')} rows="5" maxLength={3000} />
      </label>
      <button className="s-btn s-btn--primary s-btn--block" disabled={busy}>{t(busy ? 'Sending...' : 'Send message')} <Icon name="arrow" /></button>
      {reply && <div className="s-form__msg" role="status">{reply}</div>}
    </form>
  );
}

function MapBox() {
  const { t } = useLang();
  const [zoom, setZoom] = useState(1);
  return (
    <section className="s-map s-reveal" aria-label={t('Map of Colombo')}>
      <div className="s-map__img" style={{ transform: `scale(${zoom})` }} />
      <div className="s-map__pin">
        <svg viewBox="0 0 24 34" aria-hidden="true"><path d="M12 0a12 12 0 0 0-12 12c0 8 9 11 12 22C15 23 24 20 24 12A12 12 0 0 0 12 0z" fill="#1db44a" /><circle cx="12" cy="12" r="4.5" fill="#fff" /></svg>
      </div>
      <div className="s-map__box">
        <b>{t('Colombo, Sri Lanka')}</b>
        <a href="https://www.google.com/maps/search/?api=1&query=Colombo%2C+Sri+Lanka" target="_blank" rel="noopener noreferrer">{t('View larger map')}</a>
      </div>
      <div className="s-map__zoom">
        <button aria-label={t('Zoom in')} onClick={() => setZoom(Math.min(3, zoom + 0.5))}>+</button>
        <button aria-label={t('Zoom out')} onClick={() => setZoom(Math.max(1, zoom - 0.5))}>−</button>
      </div>
    </section>
  );
}

// Contact page: split layout, details on a photo panel next to the form.
export default function Contact() {
  const { openModal } = useApp();
  const { t, lang } = useLang();
  const nameInput = useRef(null);
  return (
    <main className="s-main">
      <section className="k-hero">
        <div className="s-wrap k-hero__grid">
          <aside className="k-panel">
            <img src="/img/photo-office.webp" alt="" />
            <div className="k-panel__body">
              <span className="s-eyebrow s-eyebrow--dark">{t('Contact us')}</span>
              <h1>{lang === 'si' ? <>අපි <em>කතා කරමු</em></> : <>Let's <em>talk</em></>}</h1>
              <p>{t("Questions, ideas or feedback? We'd love to hear from you.")}</p>
              <ul className="k-list">
                <li><Icon name="pin" /><span><b>{t('Visit us')}</b>{t('123 Learning Street, Colombo, Sri Lanka')}</span></li>
                <li><Icon name="mail" /><span><b>{t('Email us')}</b><a href="mailto:everythingpractically2024@gmail.com">everythingpractically2024<wbr />@gmail.com</a></span></li>
                <li><Icon name="phone" /><span><b>{t('Call us')}</b><a href="tel:+94721752918">072 175 2918</a> / <a href="tel:+94781169557">078 116 9557</a></span></li>
              </ul>
              <SocialLinks />
            </div>
          </aside>
          <ContactForm nameInput={nameInput} />
        </div>
      </section>

      <section className="s-wrap k-map">
        <MapBox />
      </section>

      <section className="s-wrap k-faq s-reveal">
        <span className="s-feature__icon"><Icon name="chat" /></span>
        <div>
          <h2>{t('Looking for a quick answer?')}</h2>
          <p>{t('Most questions about courses, accounts and certificates are answered in our FAQ.')}</p>
        </div>
        <button className="s-btn s-btn--dark" onClick={() => openModal(<FaqModal />)}>{t('View FAQ')} <Icon name="arrow" /></button>
      </section>
    </main>
  );
}
