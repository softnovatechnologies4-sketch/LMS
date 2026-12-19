import { useApp } from '../context/AppContext.jsx';
import { useLang } from '../i18n/LangContext.jsx';
import { courseImage } from '../data/courses.js';
import Icon from './Icon.jsx';
import { CourseModal } from './modals.jsx';

export default function CourseCard({ course }) {
  const { openModal } = useApp();
  const { t } = useLang();
  const open = () => openModal(<CourseModal course={course} />);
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
          {course.rating ? (
            <>
              <span className="s-rating"><Icon name="star" />{course.rating}</span>
              <span><Icon name="users" />{t('{n} students', { n: course.students })}</span>
            </>
          ) : <span>{t('New course')}</span>}
        </div>
        <button className="s-course__cta" aria-label={t('View {title}', { title: t(course.title) })} onClick={open}>
          {t('View course')} <Icon name="arrow" />
        </button>
      </div>
    </article>
  );
}
