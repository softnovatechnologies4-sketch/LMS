import { useEffect, useRef, useState } from 'react';
import { useLang } from '../i18n/LangContext.jsx';

const DELAY = 6000; // ms each slide stays on screen

// Full-width slideshow for the Home page. It moves on by itself; on touch screens a swipe also changes the slide.
// slides: [{ image, eyebrow, title, text, actions }] — image is a file in public/img
export default function HeroSlider({ slides }) {
  const [index, setIndex] = useState(0);
  const { t } = useLang();
  const touch = useRef(null);
  const total = slides.length;
  const go = (step) => setIndex((i) => (i + step + total) % total);

  // Restarting the timer on every change keeps a full DELAY after a swipe too.
  useEffect(() => {
    const timer = setTimeout(() => go(1), DELAY);
    return () => clearTimeout(timer);
  }, [index]); // eslint-disable-line react-hooks/exhaustive-deps

  const onPointerDown = (e) => { touch.current = e.clientX; };
  const onPointerUp = (e) => {
    if (touch.current === null) return;
    const dx = e.clientX - touch.current;
    touch.current = null;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  };

  return (
    <section
      className="s-slider"
      aria-roledescription="carousel"
      aria-label={t('Highlights')}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
    >
      {slides.map((s, i) => (
        <div
          key={s.image}
          className={`s-slide${i === index ? ' is-active' : ''}`}
          role="group"
          aria-roledescription="slide"
          aria-label={`${i + 1} of ${total}`}
          aria-hidden={i !== index}
          inert={i !== index}
        >
          <div className="s-slide__bg" style={{ backgroundImage: `url(/img/${s.image})` }} />
          <div className="s-wrap s-slide__content">
            <span className="s-eyebrow s-eyebrow--dark">{s.eyebrow}</span>
            {i === 0 ? <h1>{s.title}</h1> : <h2 className="s-h1">{s.title}</h2>}
            <p>{s.text}</p>
            <div className="s-actions">{s.actions}</div>
          </div>
        </div>
      ))}
    </section>
  );
}
