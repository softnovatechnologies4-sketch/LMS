import { Link, useOutletContext } from 'react-router-dom';
import { Avatar, matches, Panel, Row } from '../../components/dashboardParts.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { useLang } from '../../i18n/LangContext.jsx';
import { notifications } from '../../data/dashboard.js';
import MyCourseGrid from './MyCourseGrid.jsx';
import Icon from '../../components/Icon.jsx';
import { PaymentDrawer, PayStatus, SlipThumb } from '../../components/payments.jsx';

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
      {myCourses.filter((c) => c.progress === 100).map((c) => (
        <Row key={c.id} icon="certificate" title={t(c.title)} text={t('Certificate of completion')} value={t('Earned')} />
      ))}
    </Panel>
  );
}

export function Profile() {
  const { student, myCourses, myPayments, courses, openDrawer } = useApp();
  const { t } = useLang();
  const done = myCourses.filter((c) => c.progress === 100).length;
  const photo = <span className="pph"><Avatar name={student.name} photo={student.photo} /></span>;
  return (
    <>
    <Panel title={t('Profile')}>
      <Row media={photo} title={student.name} text={`${t('Student')} · ${student.email}`} />
      <Row icon="book" title={t('Courses completed')} text={t('Out of {n} enrolled', { n: myCourses.length })} value={done} />
      <Row icon="calendar" title={t('Learning time')} text={t('Total')} value={t(myCourses.length ? '12h 30m' : '0h')} />
    </Panel>
    <Panel
      title={t('Payment slips')}
      action={<button className="btn" onClick={() => openDrawer(<PaymentDrawer />)}><Icon name="upload" />{t('Upload payment slip')}</button>}
    >
      {myPayments.length === 0 ? (
        <p className="pay-empty">{t('Paid for a course? Upload the slip here and the admin will open it for you.')}</p>
      ) : (
        myPayments.map((p) => {
          const course = courses.find((c) => c.id === p.courseId);
          return (
            <Row
              key={p.id}
              media={<span className="slip-th"><SlipThumb slip={p.slip} /></span>}
              title={t(course.title)}
              text={[p.date, p.amount && `Rs. ${p.amount}`, p.reference].filter(Boolean).join(' · ')}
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
  const { t } = useLang();
  return (
    <Panel title={t('Notifications')}>
      {notifications.map((n) => <Row key={n.id} icon="bell" title={t(n.text)} text={t(n.time)} />)}
    </Panel>
  );
}

export function Activity() {
  const { activity } = useApp();
  const { t } = useLang();
  return (
    <Panel title={t('Recent Activity')}>
      {activity.map((a) => <Row key={a.id} icon={a.icon} title={t(a.text)} text={t(a.time)} />)}
    </Panel>
  );
}
