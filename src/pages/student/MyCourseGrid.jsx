import { Link } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { VideoModal } from '../../components/modals.jsx';
import { PaymentDrawer } from '../../components/payments.jsx';
import { courseImage } from '../../data/courses.js';
import { useApp } from '../../context/AppContext.jsx';
import { useLang } from '../../i18n/LangContext.jsx';

function MyCourseCard({ course }) {
  const { openModal } = useApp();
  const { t, lang } = useLang();
  // English titles break before "with"; Sinhala titles wrap on their own.
  const [first, rest] = lang === 'en' ? course.title.split(' with ') : [t(course.title)];
  // The player saves progress as the student watches.
  const watch = () => openModal(<VideoModal course={course} />);
  return (
    <button className="m card" onClick={watch}>
      <div className="t" style={{ backgroundImage: `url(${courseImage(course)})` }}>
        <i><Icon name="play" /></i>
      </div>
      <h3>{first}{rest && <><br />with {rest}</>}</h3>
    </button>
  );
}

export default function MyCourseGrid({ courses }) {
  const { myCourses, openDrawer } = useApp();
  const { t } = useLang();
  if (myCourses.length === 0) {
    return (
      <div className="mc-lock">
        <span><Icon name="lock" /></span>
        <div>
          <b>{t('No courses yet')}</b>
          <p>{t('Your admin gives you access to course videos. Once they do, your courses show up here.')}</p>
          <div className="mc-lock__acts">
            <button className="btn" onClick={() => openDrawer(<PaymentDrawer />)}><Icon name="upload" />{t('Upload payment slip')}</button>
            <Link to="/courses">{t('Browse courses and ask for access')} <Icon name="arrow" /></Link>
          </div>
        </div>
      </div>
    );
  }
  if (courses.length === 0) return <p>{t('No courses match your search.')}</p>;
  return <div className="mcs">{courses.map((c) => <MyCourseCard key={c.id} course={c} />)}</div>;
}
