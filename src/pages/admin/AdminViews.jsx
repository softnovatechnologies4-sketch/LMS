import { useOutletContext } from 'react-router-dom';
import { Avatar, matches, Panel, Row } from '../../components/dashboardParts.jsx';
import { AddCourseModal, AddStudentModal } from '../../components/modals.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { messages } from '../../data/dashboard.js';
import { useLang } from '../../i18n/LangContext.jsx';
import AnalyticsChart from './AnalyticsChart.jsx';
import StatCards from './StatCards.jsx';

export function AdminCourses() {
  const { query } = useOutletContext();
  const { courses, openModal } = useApp();
  const { t } = useLang();
  const shown = courses.filter((c) => matches(query, c.title, c.category, t(c.title), t(c.category)));
  return (
    <Panel title={t('Courses')} empty={!shown.length} action={<button className="btn" onClick={() => openModal(<AddCourseModal />)}>{t('Add Course')}</button>}>
      {shown.map((c) => (
        <Row key={c.id} icon="book" title={t(c.title)} text={`${t(c.category)} · ${t(c.level)}`} value={c.rating ? t('{n} students', { n: c.students }) : t('New')} />
      ))}
    </Panel>
  );
}

export function Students() {
  const { query } = useOutletContext();
  const { enrollments, openModal } = useApp();
  const { t } = useLang();
  const shown = enrollments.filter((e) => matches(query, e.name, e.course, t(e.course)));
  return (
    <Panel title={t('Students')} empty={!shown.length} action={<button className="btn" onClick={() => openModal(<AddStudentModal />)}>{t('Add Student')}</button>}>
      {shown.map((e) => (
        <Row
          key={e.id}
          media={<span className="er" style={{ width: 'calc(38 * var(--v))' }}><Avatar name={e.name} photo={e.photo} /></span>}
          title={e.name}
          text={t('Enrolled in {course}', { course: t(e.course) })}
          value={t(e.time)}
        />
      ))}
    </Panel>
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
