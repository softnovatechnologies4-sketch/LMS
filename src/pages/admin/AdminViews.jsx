import { useOutletContext } from 'react-router-dom';
import { Avatar, matches, Panel, Row } from '../../components/dashboardParts.jsx';
import { AddCourseModal, AddStudentModal } from '../../components/modals.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { messages } from '../../data/dashboard.js';
import AnalyticsChart from './AnalyticsChart.jsx';
import StatCards from './StatCards.jsx';

export function AdminCourses() {
  const { query } = useOutletContext();
  const { courses, openModal } = useApp();
  const shown = courses.filter((c) => matches(query, c.title, c.category));
  return (
    <Panel title="Courses" empty={!shown.length} action={<button className="btn" onClick={() => openModal(<AddCourseModal />)}>Add Course</button>}>
      {shown.map((c) => (
        <Row key={c.id} icon="book" title={c.title} text={`${c.category} · ${c.level}`} value={c.rating ? `${c.students} students` : 'New'} />
      ))}
    </Panel>
  );
}

export function Students() {
  const { query } = useOutletContext();
  const { enrollments, openModal } = useApp();
  const shown = enrollments.filter((e) => matches(query, e.name, e.course));
  return (
    <Panel title="Students" empty={!shown.length} action={<button className="btn" onClick={() => openModal(<AddStudentModal />)}>Add Student</button>}>
      {shown.map((e) => (
        <Row
          key={e.id}
          media={<span className="er" style={{ width: 'calc(38 * var(--v))' }}><Avatar name={e.name} photo={e.photo} /></span>}
          title={e.name}
          text={`Enrolled in ${e.course}`}
          value={e.time}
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
  const shown = messages.filter((m) => matches(query, m.name, m.text));
  return (
    <Panel title="Messages" empty={!shown.length}>
      {shown.map((m) => <Row key={m.id} icon="chat" title={m.name} text={m.text} value={m.time} />)}
    </Panel>
  );
}

export function Settings() {
  return (
    <Panel title="Settings">
      <Row icon="cap" title="Platform name" text="Shown in the header and footer" value="Deliciously Interactive" />
      <Row icon="mail" title="Support email" text="Shown on the Contact page" value="support@deliciouslyinteractive.com" />
      <Row icon="pin" title="Location" text="Shown on the Contact page" value="Colombo, Sri Lanka" />
    </Panel>
  );
}
