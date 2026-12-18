import { useRef, useState } from 'react';
import Hero from '../components/Hero.jsx';
import Icon from '../components/Icon.jsx';
import { FaqModal } from '../components/modals.jsx';
import SocialLinks from '../components/SocialLinks.jsx';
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
    <form id="cf" onSubmit={onSubmit}>
      <h2>Send Us a Message</h2>
      <p>Have a question or feedback? Fill out the form below.</p>
      <label><Icon name="user" /><input ref={nameInput} {...field('name')} placeholder="Your Name" aria-label="Your Name" autoComplete="name" /></label>
      <label><Icon name="mailOutline" /><input type="email" {...field('email')} placeholder="Your Email" aria-label="Your Email" autoComplete="email" /></label>
      <label>
        <Icon name="subject" />
        <select {...field('subject')} aria-label="Subject">
          <option value="">Select Subject</option>
          <option>General question</option>
          <option>Course enquiry</option>
          <option>Technical support</option>
          <option>Feedback</option>
        </select>
        <Icon name="chevron" className="ch" />
      </label>
      <label><Icon name="message" /><textarea {...field('message')} placeholder="Your Message..." aria-label="Your Message" /></label>
      <button className="btn">Send Message <Icon name="arrow" /></button>
      {reply && <div id="cfmsg" role="status">{reply}</div>}
    </form>
  );
}

function ContactDetails() {
  return (
    <section className="det">
      <h2>Our Contact Details</h2>
      <div className="r"><i><Icon name="pin" /></i><span>Colombo, Sri Lanka<br />123 Learning Street</span></div>
      <a className="r" href="mailto:support@deliciouslyinteractive.com"><i><Icon name="mail" /></i><span>support@deliciouslyinteractive.com</span></a>
      <a className="r big" href="tel:+94771234567"><i><Icon name="phone" /></i><span>+94 77 123 4567</span></a>
      <h3>Follow Us</h3>
      <SocialLinks />
    </section>
  );
}

function MapBox() {
  const [zoom, setZoom] = useState(1);
  return (
    <section className="mapb" aria-label="Map of Colombo">
      <div className="z" style={{ transform: `scale(${zoom})` }} />
      <div className="pin">
        <svg viewBox="0 0 24 34" aria-hidden="true"><path d="M12 0a12 12 0 0 0-12 12c0 8 9 11 12 22C15 23 24 20 24 12A12 12 0 0 0 12 0z" fill="#ea2b1f" /><circle cx="12" cy="12" r="4.5" fill="#8e120c" /></svg>
        Colombo
      </div>
      <div className="box">
        Colombo, Sri Lanka
        <a href="https://www.google.com/maps/search/?api=1&query=Colombo%2C+Sri+Lanka" target="_blank" rel="noopener noreferrer">View larger map</a>
      </div>
      <div className="zm">
        <button aria-label="Zoom in" onClick={() => setZoom(Math.min(3, zoom + 0.5))}>+</button>
        <button aria-label="Zoom out" onClick={() => setZoom(Math.max(1, zoom - 0.5))}>−</button>
      </div>
    </section>
  );
}

export default function Contact() {
  const { openModal } = useApp();
  const nameInput = useRef(null);
  const goToForm = () => {
    nameInput.current.form.scrollIntoView({ block: 'center' });
    nameInput.current.focus({ preventScroll: true });
  };
  return (
    <main className="pg">
      <Hero art="contact" pill="Get in Touch" title="Contact Us" button="Contact Us" onButton={goToForm}>
        We'd love to hear from you! <br />Let's connect and grow together.
      </Hero>
      <div className="in">
        <div className="two">
          <ContactForm nameInput={nameInput} />
          <ContactDetails />
        </div>
        <MapBox />
        <section className="ban faq">
          <h2>Frequently Asked Questions</h2>
          <p>Find answers to common questions.</p>
          <button className="btn" onClick={() => openModal(<FaqModal />)}>View FAQ <Icon name="arrow" /></button>
        </section>
      </div>
    </main>
  );
}
