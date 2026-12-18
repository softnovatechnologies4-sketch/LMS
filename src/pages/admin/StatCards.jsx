import Icon from '../../components/Icon.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { stats } from '../../data/dashboard.js';

// The four number cards at the top of the admin dashboard and the Analytics page.
export default function StatCards({ days = 30, style }) {
  const { totalCourses } = useApp();
  const s = stats[days];
  const cards = [
    { icon: 'book', label: 'Total Courses', value: totalCourses, change: s.newCourses },
    { icon: 'users', label: 'Total Students', value: s.students, change: s.studentsUp },
    { icon: 'playCircle', label: 'Total Views', value: s.views, change: s.viewsUp },
    { icon: 'certificate', label: 'Completion Rate', value: s.completion, change: s.completionUp },
  ];
  return (
    <div className="ks" style={style}>
      {cards.map((c) => (
        <div className="kpi card" key={c.label}>
          <div className="kpi__top">
            <span>{c.label}</span>
            <i><Icon name={c.icon} /></i>
          </div>
          <b>{c.value}</b>
          <div className="kpi__foot">
            <em><Icon name="arrowUp" />{c.change}</em>
            <small>last {days} days</small>
          </div>
        </div>
      ))}
    </div>
  );
}
