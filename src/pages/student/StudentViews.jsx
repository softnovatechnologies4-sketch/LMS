import { Link, useOutletContext } from 'react-router-dom';
import { matches, Panel, Row } from '../../components/dashboardParts.jsx';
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
  const photo = <img src="/img/p-nisal.webp" alt="" style={{ width: 'calc(64 * var(--v))', borderRadius: '50%' }} />;
  return (
    <Panel title="Profile">
      <Row media={photo} title="Nisal Amarasekara" text="Student" />
      <Row icon="book" title="Courses completed" text="Out of 6 enrolled" value="4" />
      <Row icon="calendar" title="Learning time" text="Total" value="12h 30m" />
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
