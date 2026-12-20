import Icon from '../../components/Icon.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { millis } from '../../lib/api.js';
import { useLang } from '../../i18n/LangContext.jsx';

// The four number cards at the top of the admin dashboard and the Analytics page.
// Worked out from the live data; the small line under each number covers the chosen period.
export default function StatCards({ days = 30, style }) {
  const { courses, students, dailyStats } = useApp();
  const { t } = useLang();
  const since = Date.now() - days * 86400000;
  const fresh = (list) => list.filter((x) => millis(x.createdAt) >= since).length;
  const sinceDay = new Date(since).toLocaleDateString('en-CA');
  const views = dailyStats.reduce((sum, d) => sum + (d.views ?? 0), 0);
  const recentViews = dailyStats.filter((d) => d.id >= sinceDay).reduce((sum, d) => sum + (d.views ?? 0), 0);
  // Completion: of all the courses opened for students, how many they finished.
  const opened = students.reduce((sum, s) => sum + s.access.length, 0);
  const finished = students.reduce((sum, s) => sum + Object.values(s.progress ?? {}).filter((p) => p === 100).length, 0);
  const cards = [
    { icon: 'book', label: 'Total Courses', value: courses.length, change: t('+{n} new', { n: fresh(courses) }) },
    { icon: 'users', label: 'Total Students', value: students.length, change: t('+{n} new', { n: fresh(students) }) },
    { icon: 'playCircle', label: 'Total Views', value: views.toLocaleString('en'), change: t('+{n}', { n: recentViews }) },
    { icon: 'certificate', label: 'Completion Rate', value: `${opened ? Math.round((finished / opened) * 100) : 0}%`, change: t('{n} done', { n: finished }) },
  ];
  return (
    <div className="ks" style={style}>
      {cards.map((c) => (
        <div className="kpi card" key={c.label}>
          <div className="kpi__top">
            <span>{t(c.label)}</span>
            <i><Icon name={c.icon} /></i>
          </div>
          <b>{c.value}</b>
          <div className="kpi__foot">
            <em><Icon name="arrowUp" />{c.change}</em>
            <small>{c.label === 'Completion Rate' ? t('all time') : t('last {n} days', { n: days })}</small>
          </div>
        </div>
      ))}
    </div>
  );
}
