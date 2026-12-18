import { useApp } from '../context/AppContext.jsx';
import Icon from './Icon.jsx';
import { CourseModal } from './modals.jsx';

export default function CourseCard({ course }) {
  const { openModal } = useApp();
  const open = () => openModal(<CourseModal course={course} />);
  return (
    <article className="s-course s-reveal">
      <div className="s-course__media">
        <img src={`/img/${course.image}`} alt="" loading="lazy" />
        <span className="s-chip">{course.category}</span>
      </div>
      <div className="s-course__body">
        <span className="s-course__level">{course.level}</span>
        <h3>{course.title}</h3>
        <p>{course.description}</p>
        <div className="s-course__meta">
          {course.rating ? (
            <>
              <span className="s-rating"><Icon name="star" />{course.rating}</span>
              <span><Icon name="users" />{course.students} students</span>
            </>
          ) : <span>New course</span>}
        </div>
        <button className="s-course__cta" aria-label={`View ${course.title}`} onClick={open}>
          View course <Icon name="arrow" />
        </button>
      </div>
    </article>
  );
}
