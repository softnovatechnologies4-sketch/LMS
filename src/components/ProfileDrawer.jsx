import { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { useLang } from '../i18n/LangContext.jsx';
import { NIC_PATTERN } from './requests.jsx';

// Side panel: the student changes their own details. Course access stays with the admin.
export default function ProfileDrawer() {
  const { student, updateProfile, resetPassword, closeModal } = useApp();
  const { t } = useLang();
  const [busy, setBusy] = useState(false);
  const onSubmit = async (event) => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const fields = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]));
    setBusy(true);
    if (await updateProfile({ ...fields, nic: fields.nic.toUpperCase() })) closeModal();
    else setBusy(false);
  };
  return (
    <form className="dw" onSubmit={onSubmit}>
      <header className="dw__head">
        <h2>{t('Edit profile')}</h2>
        <p>{student.email}</p>
      </header>
      <fieldset className="dw__body" disabled={busy}>
        <section className="dw__step">
          <h3><i>1</i>{t('Your details')}</h3>
          <label>{t('Full name')}<input name="name" required defaultValue={student.name} autoComplete="name" /></label>
          <label>{t('Phone number')}<input name="phone" type="tel" required pattern="[+0-9 ]{9,15}" defaultValue={student.phone} autoComplete="tel" /></label>
          <label>{t('Address')}<textarea name="address" required rows={2} defaultValue={student.address} autoComplete="street-address" /></label>
          <label>{t('NIC number')}<input name="nic" pattern={NIC_PATTERN} defaultValue={student.nic} title={t('9 digits and V, or 12 digits')} autoComplete="off" /></label>
        </section>
        <section className="dw__step">
          <h3><i>2</i>{t('Password')}</h3>
          <p className="dw__note">{t('We will email you a link to choose a new password.')}</p>
          <button type="button" className="btn alt" onClick={() => resetPassword(student.email)}>{t('Send password reset email')}</button>
        </section>
      </fieldset>
      <footer className="dw__foot">
        <div>
          <button type="button" className="btn alt" onClick={closeModal} disabled={busy}>{t('Cancel')}</button>
          <button className="btn" disabled={busy}>{t(busy ? 'Saving...' : 'Save changes')}</button>
        </div>
      </footer>
    </form>
  );
}
