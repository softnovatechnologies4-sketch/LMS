import { useOutletContext } from 'react-router-dom';
import { Avatar, matches, Panel, Row } from '../../components/dashboardParts.jsx';
import Icon from '../../components/Icon.jsx';
import { AccessDrawer, AddStudentDrawer } from '../../components/access.jsx';
import { AddCourseDrawer, VideoModal } from '../../components/modals.jsx';
import { PayStatus, SlipModal, SlipThumb } from '../../components/payments.jsx';
import { courseImage } from '../../data/courses.js';
import { useApp } from '../../context/AppContext.jsx';
import { useLang } from '../../i18n/LangContext.jsx';
import AnalyticsChart from './AnalyticsChart.jsx';
import StatCards from './StatCards.jsx';

export function AdminCourses() {
  const { query } = useOutletContext();
  const { courses, openModal, openDrawer } = useApp();
  const { t } = useLang();
  const shown = courses.filter((c) => matches(query, c.title, c.category, t(c.title), t(c.category)));
  return (
    <Panel
      title={t('Courses')}
      empty={!shown.length}
      action={<button className="btn" onClick={() => openDrawer(<AddCourseDrawer />)}><Icon name="plus" />{t('Add Course')}</button>}
    >
      {/* Video cards: thumbnail with the video length, then the title and details */}
      <div className="yt-grid">
        {shown.map((c) => (
          <article className="yt" key={c.id}>
            <button className="yt__thumb" onClick={() => openModal(<VideoModal course={c} />)} aria-label={t('Play {title}', { title: t(c.title) })}>
              <img src={courseImage(c)} alt="" loading="lazy" />
              <span className="yt__play"><Icon name="play" /></span>
              {c.duration && <span className="yt__dur">{c.duration}</span>}
              {!c.rating && <span className="yt__new">{t('New')}</span>}
            </button>
            <div className="yt__body">
              <img className="yt__logo" src="/img/logo.webp" alt="" />
              <div>
                <h3>{t(c.title)}</h3>
                <p>{t(c.category)} · {t(c.level)}</p>
                <p>{c.rating ? <>{t('{n} students', { n: c.students })} · ★ {c.rating}</> : t('Just added')}</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </Panel>
  );
}

// Every student with the courses they can open. "Manage access" opens the side panel.
// Payment slips sent by students. Approving one opens that course for the student.
function PaymentSlips() {
  const { payments, students, courses, openModal, reviewPayment } = useApp();
  const { t } = useLang();
  if (!payments.length) return null;
  const waiting = payments.filter((p) => p.status === 'pending').length;
  return (
    <Panel title={<>{t('Payment slips')}{waiting > 0 && <span className="pay-count">{waiting}</span>}</>}>
      <div className="slp">
        {payments.map((p) => {
          const who = students.find((s) => s.id === p.studentId);
          const course = courses.find((c) => c.id === p.courseId);
          return (
            <div className="slp__row" key={p.id}>
              <button className="slip-th slip-th--btn" onClick={() => openModal(<SlipModal slip={p.slip} />)} aria-label={t('View slip')}>
                <SlipThumb slip={p.slip} />
              </button>
              <span className="slp__who"><b>{who.name}</b><small>{t(course.title)}</small></span>
              <span className="slp__meta">{[p.date, p.amount && `Rs. ${p.amount}`, p.reference].filter(Boolean).join(' · ')}</span>
              {p.status === 'pending' ? (
                <span className="slp__acts">
                  <button className="btn alt" onClick={() => reviewPayment(p.id, false)}>{t('Reject')}</button>
                  <button className="btn" onClick={() => reviewPayment(p.id, true)}><Icon name="check" />{t('Approve')}</button>
                </span>
              ) : (
                <PayStatus status={p.status} />
              )}
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

export function Students() {
  const { query } = useOutletContext();
  const { students, courses, openDrawer } = useApp();
  const { t } = useLang();
  const shown = students.filter((s) => matches(query, s.name, s.email));
  const accessText = (n) => (n === 0 ? t('No access yet') : n === courses.length ? t('All courses') : n === 1 ? t('1 course') : t('{n} courses', { n }));
  return (
    <>
    <PaymentSlips />
    <Panel
      title={t('Students')}
      empty={!shown.length}
      action={<button className="btn" onClick={() => openDrawer(<AddStudentDrawer />)}><Icon name="plus" />{t('Add Student')}</button>}
    >
      <div className="stl">
        {shown.map((s) => {
          const open = courses.filter((c) => s.access.includes(c.id));
          return (
            <div className="stl__row" key={s.id}>
              <Avatar name={s.name} photo={s.photo} />
              <span className="stl__who"><b>{s.name}</b><small>{s.email}</small></span>
              <span className="stl__courses">
                {open.slice(0, 2).map((c) => <em key={c.id}>{t(c.title)}</em>)}
                {open.length > 2 && <em className="more">+{open.length - 2}</em>}
              </span>
              <span className={`stl__count${open.length ? '' : ' is-none'}`}><Icon name={open.length ? 'check' : 'lock'} />{accessText(open.length)}</span>
              <button className="btn alt stl__btn" onClick={() => openDrawer(<AccessDrawer studentId={s.id} />)}>{t('Manage access')}</button>
            </div>
          );
        })}
      </div>
    </Panel>
    </>
  );
}

export function Analytics() {
  return (
    <>
      <div className="rw" style={{ gridTemplateColumns: '1fr' }}><AnalyticsChart /></div>
      <StatCards style={{ marginTop: 'calc(16 * var(--v))' }} />
    </>
  );
}

export function Messages() {
  const { query } = useOutletContext();
  const { messages } = useApp();
  const { t } = useLang();
  const shown = messages.filter((m) => matches(query, m.name, m.text, t(m.text)));
  return (
    <Panel title={t('Messages')} empty={!shown.length}>
      {shown.map((m) => <Row key={m.id} icon="chat" title={m.name} text={t(m.text)} value={t(m.time)} />)}
    </Panel>
  );
}

export function Settings() {
  const { t } = useLang();
  return (
    <Panel title={t('Settings')}>
      <Row icon="cap" title={t('Platform name')} text={t('Shown in the header and footer')} value="Everything Practically" />
      <Row icon="mail" title={t('Support email')} text={t('Shown on the Contact page')} value="support@deliciouslyinteractive.com" />
      <Row icon="pin" title={t('Location')} text={t('Shown on the Contact page')} value={t('Colombo, Sri Lanka')} />
    </Panel>
  );
}
