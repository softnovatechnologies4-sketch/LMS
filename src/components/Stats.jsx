import { useApp } from '../context/AppContext.jsx';
import { useLang } from '../i18n/LangContext.jsx';

import { seconds } from '../data/courses.js';

const short = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));

// Numbers worked out from the course catalogue, so they stay true when courses change.
export default function Stats({ overlap }) {
  const { courses } = useApp();
  const { t } = useLang();
  const learners = courses.reduce((sum, c) => sum + (c.enrolled ?? 0), 0);
  const hours = Math.round(courses.reduce((sum, c) => sum + seconds(c.duration), 0) / 3600);
  const stats = [
    [short(learners), 'Learners enrolled'],
    [courses.length, 'Expert-led courses'],
    [hours, 'Hours of video'],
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
