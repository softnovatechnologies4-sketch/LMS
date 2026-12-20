import { useLang } from '../i18n/LangContext.jsx';
import Icon from './Icon.jsx';

// True when any of the texts contains the search query.
export const matches = (query, ...texts) => texts.join(' ').toLowerCase().includes(query.trim().toLowerCase());

// Shown while Firebase checks who is signed in.
export function Loading() {
  const { t } = useLang();
  return <div className="loading" role="status"><span className="loading__spin" />{t('Loading...')}</div>;
}

export function ProgressBar({ value, green }) {
  return <div className={`bar ${green ? 'g' : ''}`}><i style={{ width: `${value}%` }} /></div>;
}

export function Avatar({ name, photo }) {
  return photo ? <img src={`/img/${photo}`} alt="" /> : <span className="av">{name.trim()[0]}</span>;
}

// A white card with a heading, used by every inner dashboard page.
export function Panel({ title, action, empty, children }) {
  const { t } = useLang();
  return (
    <section className="sub card">
      <header><h2>{title}</h2>{action}</header>
      {empty ? <p>{t('Nothing matches your search.')}</p> : children}
    </section>
  );
}

export function Row({ icon, media, title, text, value }) {
  return (
    <div className="row">
      {media ?? <span className="ic"><Icon name={icon} /></span>}
      <span><b>{title}</b><small>{text}</small></span>
      <span>{value}</span>
    </div>
  );
}

export function Select({ label, value, onChange, options }) {
  return (
    <span className="sel">
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </select>
      <Icon name="chevron" />
    </span>
  );
}
