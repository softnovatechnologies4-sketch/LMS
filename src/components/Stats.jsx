import { useApp } from '../context/AppContext.jsx';
import { useLang } from '../i18n/LangContext.jsx';

// "2.5k" -> 2500
const count = (s) => (String(s).toLowerCase().endsWith('k') ? parseFloat(s) * 1000 : parseFloat(s)) || 0;

// Numbers worked out from the course catalogue, so they stay true when courses change.
export default function Stats({ overlap }) {
  const { courses } = useApp();
  const { t } = useLang();
  const learners = courses.reduce((sum, c) => sum + count(c.students), 0);
  const rated = courses.filter((c) => c.rating);
  const avg = rated.length ? rated.reduce((s, c) => s + c.rating, 0) / rated.length : 0;
  const stats = [
    [`${(learners / 1000).toFixed(1)}k+`, 'Learners enrolled'],
    [courses.length, 'Expert-led courses'],
    [avg.toFixed(1), 'Average rating'],
    [new Set(courses.map((c) => c.category)).size, 'Topics to explore'],
  ];
  return (
    <div className={`s-stats s-reveal${overlap ? ' s-stats--overlap' : ''}`}>
      {stats.map(([value, label]) => (
        <div key={label}><b>{value}</b><span>{t(label)}</span></div>
      ))}
    </div>
  );
}
