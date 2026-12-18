import { useLang } from '../i18n/LangContext.jsx';
import Icon from './Icon.jsx';

// Button that switches the site between English and Sinhala.
// It always shows the language you would switch TO, written in that language.
export default function LangToggle({ className = '' }) {
  const { lang, setLang } = useLang();
  const next = lang === 'si' ? 'en' : 'si';
  return (
    <button
      type="button"
      className={`lang-btn ${className}`}
      onClick={() => setLang(next)}
      lang={next}
      aria-label={next === 'si' ? 'සිංහලෙන් බලන්න (View in Sinhala)' : 'View in English'}
    >
      <Icon name="globe" />
      <span className="lang-btn__full">{next === 'si' ? 'සිංහල' : 'English'}</span>
      <span className="lang-btn__short" aria-hidden="true">{next === 'si' ? 'සිං' : 'EN'}</span>
    </button>
  );
}
