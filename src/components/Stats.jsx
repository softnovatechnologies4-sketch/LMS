import { useApp } from '../context/AppContext.jsx';
import { useLang } from '../i18n/LangContext.jsx';


const short = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));

// Numbers worked out from the course catalogue, so they stay true when courses change.
export default function Stats({ overlap }) {
  const { courses, categories } = useApp();
  const { t } = useLang();
  const learners = courses.reduce((sum, c) => sum + (c.enrolled ?? 0), 0);
  const videos = courses.filter((c) => c.hasVideo).length;
  const topics = categories.length || new Set(courses.map((c) => c.category)).size;
  const stats = [
    [short(learners), 'Learners enrolled'],
    [courses.length, 'Expert-led courses'],
    [videos, 'Video lessons'],
    [topics, 'Learning topics'],
  ];
  return (
    <div className={`s-stats s-reveal${overlap ? ' s-stats--overlap' : ''}`}>
      {stats.map(([value, label]) => (
        <div key={label}><b>{value}</b><span>{t(label)}</span></div>
      ))}
    </div>
  );
}
