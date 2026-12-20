import { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Avatar, matches, Panel, Row } from '../../components/dashboardParts.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { useLang } from '../../i18n/LangContext.jsx';
import MyCourseGrid from './MyCourseGrid.jsx';
import Icon from '../../components/Icon.jsx';
import { PaymentDrawer, PayStatus, SlipThumb } from '../../components/payments.jsx';
import { NIC_PATTERN } from '../../components/requests.jsx';
import { dateOf } from '../../lib/api.js';

export function MyCourses() {
  const { query } = useOutletContext();
  const { myCourses } = useApp();
  const { t } = useLang();
  return (
    <Panel title={t('My Courses')} action={<Link className="btn" to="/courses">{t('Browse Courses')}</Link>}>
      <MyCourseGrid courses={myCourses.filter((c) => matches(query, c.title, t(c.title)))} />
    </Panel>
  );
}

export function Certificates() {
  const { myCourses } = useApp();
  const { t } = useLang();
  return (
    <Panel title={t('Certificates')}>
      {!myCourses.some((c) => c.progress === 100) && <p className="pay-empty">{t('Finish a course to earn its certificate.')}</p>}
      {myCourses.filter((c) => c.progress === 100).map((c) => (
        <Row key={c.id} icon="certificate" title={t(c.title)} text={t('Certificate of completion')} value={t('Earned')} />
      ))}
    </Panel>
  );
}

// Hours and minutes, e.g. "3h 20m" (Sinhala: "පැය 3 මිනි 20").
export function learningTime(seconds, lang) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return lang === 'si' ? `පැය ${h} මිනි ${m}` : `${h}h ${m}m`;
}

// Side panel: the student changes their own details. Course access stays with the admin.
function ProfileDrawer() {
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
          <label>{t('Phone number')}<input name="phone" type="tel" pattern="[+0-9 ]{9,15}" defaultValue={student.phone} autoComplete="tel" /></label>
          <label>{t('Address')}<textarea name="address" rows={2} defaultValue={student.address} autoComplete="street-address" /></label>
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

export function Profile() {
  const { student, myCourses, myPayments, courseById, openDrawer, watchedSeconds } = useApp();
  const { t, lang } = useLang();
  const done = myCourses.filter((c) => c.progress === 100).length;
  const photo = <span className="pph"><Avatar name={student.name} photo={student.photo} /></span>;
  return (
    <>
    <Panel title={t('Profile')} action={<button className="btn alt" onClick={() => openDrawer(<ProfileDrawer />)}>{t('Edit profile')}</button>}>
      <Row media={photo} title={student.name} text={`${t('Student')} · ${student.email}`} />
      {student.phone && <Row icon="phone" title={t('Phone number')} text={student.phone} />}
      {student.address && <Row icon="pin" title={t('Address')} text={student.address} />}
      {student.nic && <Row icon="user" title={t('NIC number')} text={student.nic} />}
      <Row icon="book" title={t('Courses completed')} text={t('Out of {n} enrolled', { n: myCourses.length })} value={done} />
      <Row icon="calendar" title={t('Learning time')} text={t('Total')} value={learningTime(watchedSeconds, lang)} />
    </Panel>
    <Panel
      title={t('Payment slips')}
      action={<button className="btn" onClick={() => openDrawer(<PaymentDrawer />)}><Icon name="upload" />{t('Upload payment slip')}</button>}
    >
      {myPayments.length === 0 ? (
        <p className="pay-empty">{t('Paid for a course? Upload the slip here and the admin will open it for you.')}</p>
      ) : (
        myPayments.map((p) => {
          return (
            <Row
              key={p.id}
              media={<span className="slip-th"><SlipThumb slip={p.slip} /></span>}
              title={t(courseById(p.courseId)?.title ?? p.courseTitle)}
              text={[dateOf(p.createdAt), p.amount && `Rs. ${p.amount}`, p.reference].filter(Boolean).join(' · ')}
              value={<PayStatus status={p.status} />}
            />
          );
        })
      )}
    </Panel>
    </>
  );
}

export function Notifications() {
  const { notifications } = useApp();
  const { t } = useLang();
  return (
    <Panel title={t('Notifications')}>
      {notifications.length === 0 && <p className="pay-empty">{t('No notifications yet. You will see here when the admin answers your requests.')}</p>}
      {notifications.map((n) => <Row key={n.id} icon="bell" title={t(n.text)} text={n.time} />)}
    </Panel>
  );
}

export function Activity() {
  const { activity } = useApp();
  const { t } = useLang();
  return (
    <Panel title={t('Recent Activity')}>
      {activity.map((a) => <Row key={a.id} icon={a.icon} title={t(a.text)} text={a.time} />)}
    </Panel>
  );
}
