import Icon from '../../components/Icon.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { stats } from '../../data/dashboard.js';

export default function StatCards({ days = 30, style }) {
  const { totalCourses } = useApp();
  const s = stats[days];
  const cards = [
    { icon: 'courseTile', label: 'Total Courses', value: totalCourses, change: s.newCourses, color: '#5a17ee', background: 'linear-gradient(120deg, #ece7fc, #e8defb)' },
    { icon: 'users', label: 'Total Students', value: s.students, change: s.studentsUp, color: '#0f62fe', background: 'linear-gradient(120deg, #dbe8fd, #cfe0fc)' },
    { icon: 'playCircle', label: 'Total Views', value: s.views, change: s.viewsUp, color: '#10a862', background: 'linear-gradient(120deg, #d3f0e4, #b9e8d6)' },
    { icon: 'check', label: 'Completion Rate', value: s.completion, change: s.completionUp, color: '#ff9a12', background: 'linear-gradient(120deg, #fdebdd, #fde0c6)' },
  ];
  return (
    <div className="ks" style={style}>
      {cards.map((c) => (
        <div className="k" key={c.label} style={{ background: c.background }}>
          <i style={{ color: c.color }}><Icon name={c.icon} /></i>
          <div><span>{c.label}</span><b>{c.value}</b><em><Icon name="arrowUp" />{c.change}</em></div>
        </div>
      ))}
    </div>
  );
}
