import { useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import SocialLinks from '../components/SocialLinks.jsx';
import { FaqModal } from '../components/modals.jsx';
import { useApp } from '../context/AppContext.jsx';

const empty = { name: '', email: '', subject: '', message: '' };

function ContactForm({ nameInput }) {
  const [form, setForm] = useState(empty);
  const [reply, setReply] = useState('');
  const field = (name) => ({
    name,
    required: true,
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
  });

  const onSubmit = (event) => {
    event.preventDefault();
    // Send `form` to your backend or email service here.
    setReply(`Thanks, ${form.name.trim()}. Your message looks good, but this preview isn't connected to email yet, so nothing was sent.`);
    setForm(empty);
  };

  return (
    <form className="s-form s-reveal" onSubmit={onSubmit}>
      <h2>Send us a message</h2>
      <p>Have a question or feedback? Fill out the form and we will get back to you.</p>
      <div className="s-form__row">
        <label className="s-input">
          <span>Your name</span>
          <input ref={nameInput} {...field('name')} placeholder="e.g. Kasun Perera" autoComplete="name" />
        </label>
        <label className="s-input">
          <span>Email address</span>
          <input type="email" {...field('email')} placeholder="you@example.com" autoComplete="email" />
        </label>
      </div>
      <label className="s-input">
        <span>Subject</span>
        <select {...field('subject')}>
          <option value="">Select a subject</option>
          <option>General question</option>
          <option>Course enquiry</option>
          <option>Technical support</option>
          <option>Feedback</option>
        </select>
        <Icon name="chevron" className="s-input__chev" />
      </label>
      <label className="s-input">
        <span>Message</span>
        <textarea {...field('message')} placeholder="How can we help?" rows="5" />
      </label>
      <button className="s-btn s-btn--primary s-btn--block">Send message <Icon name="arrow" /></button>
      {reply && <div className="s-form__msg" role="status">{reply}</div>}
    </form>
  );
}

function MapBox() {
  const [zoom, setZoom] = useState(1);
  return (
    <section className="s-map s-reveal" aria-label="Map of Colombo">
      <div className="s-map__img" style={{ transform: `scale(${zoom})` }} />
      <div className="s-map__pin">
        <svg viewBox="0 0 24 34" aria-hidden="true"><path d="M12 0a12 12 0 0 0-12 12c0 8 9 11 12 22C15 23 24 20 24 12A12 12 0 0 0 12 0z" fill="#1db44a" /><circle cx="12" cy="12" r="4.5" fill="#fff" /></svg>
      </div>
      <div className="s-map__box">
        <b>Colombo, Sri Lanka</b>
        <a href="https://www.google.com/maps/search/?api=1&query=Colombo%2C+Sri+Lanka" target="_blank" rel="noopener noreferrer">View larger map</a>
      </div>
      <div className="s-map__zoom">
        <button aria-label="Zoom in" onClick={() => setZoom(Math.min(3, zoom + 0.5))}>+</button>
        <button aria-label="Zoom out" onClick={() => setZoom(Math.max(1, zoom - 0.5))}>−</button>
      </div>
    </section>
  );
}

// Contact page: split layout, details on a photo panel next to the form.
export default function Contact() {
  const { openModal } = useApp();
  const nameInput = useRef(null);
  return (
    <main className="s-main">
      <section className="k-hero">
        <div className="s-wrap k-hero__grid">
          <aside className="k-panel">
            <img src="/img/photo-office.webp" alt="" />
            <div className="k-panel__body">
              <span className="s-eyebrow s-eyebrow--dark">Contact us</span>
              <h1>Let's <em>talk</em></h1>
              <p>Questions, ideas or feedback? We'd love to hear from you.</p>
              <ul className="k-list">
                <li><Icon name="pin" /><span><b>Visit us</b>123 Learning Street, Colombo, Sri Lanka</span></li>
                <li><Icon name="mail" /><span><b>Email us</b><a href="mailto:support@deliciouslyinteractive.com">support@<wbr />deliciouslyinteractive.com</a></span></li>
                <li><Icon name="phone" /><span><b>Call us</b><a href="tel:+94771234567">+94 77 123 4567</a></span></li>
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
          <h2>Looking for a quick answer?</h2>
          <p>Most questions about courses, accounts and certificates are answered in our FAQ.</p>
        </div>
        <button className="s-btn s-btn--dark" onClick={() => openModal(<FaqModal />)}>View FAQ <Icon name="arrow" /></button>
      </section>
    </main>
  );
}
