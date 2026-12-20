import { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { courseImage } from '../data/courses.js';
import { useLang } from '../i18n/LangContext.jsx';

// Sri Lankan NIC: old style 9 digits + V or X (e.g. 951234567V), or new style 12 digits.
export const NIC_PATTERN = '[0-9]{9}[VvXx]|[0-9]{12}';

// Side panel: the student asks for a course with their name, address, email and NIC.
export function RequestDrawer({ course }) {
  const { student, requestAccess, closeModal } = useApp();
  const { t } = useLang();
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event) => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const details = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]));
    setBusy(true);
    if (await requestAccess(course, { ...details, nic: details.nic.toUpperCase() })) closeModal();
    else setBusy(false);
  };

  return (
    <form className="dw" onSubmit={onSubmit}>
      <header className="dw__head">
        <h2>{t('Request access')}</h2>
        <p>{t('Send your details. The admin checks them and opens the course for you.')}</p>
      </header>
      <div className="dw__body">
        <div className="ap__who rq__course">
          <img src={courseImage(course)} alt="" />
          <span><b>{t(course.title)}</b><small>{t(course.category)} · {t(course.level)}</small></span>
        </div>
        <section className="dw__step">
          <h3><i>1</i>{t('Your details')}</h3>
          <label>{t('Full name')}<input name="name" required defaultValue={student.name} autoComplete="name" /></label>
          <label>{t('Address')}<textarea name="address" required rows={2} defaultValue={student.address ?? ''} autoComplete="street-address" /></label>
          <label>{t('Email address')}<input name="email" type="email" required defaultValue={student.email} autoComplete="email" /></label>
          <label>
            {t('NIC number')}
            <input name="nic" required pattern={NIC_PATTERN} defaultValue={student.nic ?? ''} placeholder="200012345678" title={t('9 digits and V, or 12 digits')} autoComplete="off" />
          </label>
          <p className="dw__note">{t('9 digits and V, or 12 digits')}</p>
        </section>
      </div>
      <footer className="dw__foot">
        <div>
          <button type="button" className="btn alt" onClick={closeModal} disabled={busy}>{t('Cancel')}</button>
          <button className="btn" disabled={busy}>{t(busy ? 'Sending...' : 'Send request')}</button>
        </div>
      </footer>
    </form>
  );
}
