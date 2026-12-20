import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { useLang } from '../i18n/LangContext.jsx';
import { courseImage } from '../data/courses.js';
import Icon from './Icon.jsx';
import { CourseModal } from './modals.jsx';

export default function CourseCard({ course }) {
  const { openModal, student, isAdmin } = useApp();
  const navigate = useNavigate();
  const { t } = useLang();
  // Visitors without an account sign up first, then come back to this course.
  const open = () => (student || isAdmin ? openModal(<CourseModal course={course} />) : navigate('/register', { state: { courseId: course.id } }));
  return (
    <article className="s-course s-reveal">
      <div className="s-course__media">
        <img src={courseImage(course)} alt="" loading="lazy" />
        <span className="s-chip">{t(course.category)}</span>
      </div>
      <div className="s-course__body">
        <span className="s-course__level">{t(course.level)}</span>
        <h3>{t(course.title)}</h3>
        <p>{t(course.description)}</p>
        <div className="s-course__meta">
          {course.duration && <span><Icon name="playCircle" />{course.duration}</span>}
          {course.enrolled > 0 ? <span><Icon name="users" />{t('{n} students', { n: course.enrolled })}</span> : <span>{t('New course')}</span>}
        </div>
        <button className="s-course__cta" aria-label={t('View {title}', { title: t(course.title) })} onClick={open}>
          {t('View course')} <Icon name="arrow" />
        </button>
      </div>
    </article>
  );
}
