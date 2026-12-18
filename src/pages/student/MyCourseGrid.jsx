import { Link } from 'react-router-dom';
import { ProgressBar } from '../../components/dashboardParts.jsx';
import Icon from '../../components/Icon.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { useLang } from '../../i18n/LangContext.jsx';

function MyCourseCard({ course }) {
  const { continueCourse } = useApp();
  const { t, lang } = useLang();
  // English titles break before "with"; Sinhala titles wrap on their own.
  const [first, rest] = lang === 'en' ? course.title.split(' with ') : [t(course.title)];
  return (
    <button className="m card" onClick={() => continueCourse(course)}>
      <div className="t" style={{ backgroundImage: `url(/img/${course.image})` }}>
        <i><Icon name="play" /></i>
        <span className={course.status === 'Enrolled' ? '' : 'g'}>{t(course.status)}</span>
      </div>
      <h3>{first}{rest && <><br />with {rest}</>}</h3>
      <div className="p"><ProgressBar value={course.progress} green={course.progress === 100} />{course.progress}%</div>
    </button>
  );
}

export default function MyCourseGrid({ courses }) {
  const { myCourses } = useApp();
  const { t } = useLang();
  if (myCourses.length === 0) {
    return <p className="mc-empty">{t("You haven't enrolled in any courses yet.")} <Link to="/courses">{t('Browse courses')}</Link></p>;
  }
  if (courses.length === 0) return <p>{t('No courses match your search.')}</p>;
  return <div className="mcs">{courses.map((c) => <MyCourseCard key={c.id} course={c} />)}</div>;
}
