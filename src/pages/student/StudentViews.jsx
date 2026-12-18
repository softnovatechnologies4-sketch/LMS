import { Link, useOutletContext } from 'react-router-dom';
import { Avatar, matches, Panel, Row } from '../../components/dashboardParts.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { notifications } from '../../data/dashboard.js';
import MyCourseGrid from './MyCourseGrid.jsx';

export function MyCourses() {
  const { query } = useOutletContext();
  const { myCourses } = useApp();
  return (
    <Panel title="My Courses" action={<Link className="btn" to="/courses">Browse Courses</Link>}>
      <MyCourseGrid courses={myCourses.filter((c) => matches(query, c.title))} />
    </Panel>
  );
}

export function Certificates() {
  const { myCourses } = useApp();
  return (
    <Panel title="Certificates">
      {myCourses.filter((c) => c.progress === 100).map((c) => (
        <Row key={c.id} icon="certificate" title={c.title} text="Certificate of completion" value="Earned" />
      ))}
    </Panel>
  );
}

export function Profile() {
  const { student, myCourses } = useApp();
  const done = myCourses.filter((c) => c.progress === 100).length;
  const photo = <span className="pph"><Avatar name={student.name} photo={student.photo} /></span>;
  return (
    <Panel title="Profile">
      <Row media={photo} title={student.name} text={`Student · ${student.email}`} />
      <Row icon="book" title="Courses completed" text={`Out of ${myCourses.length} enrolled`} value={done} />
      <Row icon="calendar" title="Learning time" text="Total" value={myCourses.length ? '12h 30m' : '0h'} />
    </Panel>
  );
}

export function Notifications() {
  return (
    <Panel title="Notifications">
      {notifications.map((n) => <Row key={n.id} icon="bell" title={n.text} text={n.time} />)}
    </Panel>
  );
}

export function Activity() {
  const { activity } = useApp();
  return (
    <Panel title="Recent Activity">
      {activity.map((a) => <Row key={a.id} icon={a.icon} title={a.text} text={a.time} />)}
    </Panel>
  );
}
