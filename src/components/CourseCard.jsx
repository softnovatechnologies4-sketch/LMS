import { useApp } from '../context/AppContext.jsx';
import Icon from './Icon.jsx';
import { CourseModal } from './modals.jsx';

export default function CourseCard({ course }) {
  const { openModal } = useApp();
  return (
    <article className="cc">
      <div className="th" style={{ backgroundImage: `url(/img/${course.image})` }}>
        <span style={{ background: `linear-gradient(90deg, ${course.badge})` }}>{course.category}</span>
      </div>
      <div className="bd">
        <h3>{course.title}</h3>
        <p>{course.description}</p>
        <div className="rt">
          {course.rating ? <><Icon name="star" /><b>{course.rating}</b>({course.students} students)</> : 'New course'}
        </div>
        <button className="vw" aria-label={`View ${course.title}`} onClick={() => openModal(<CourseModal course={course} />)}>
          View Course <Icon name="arrow" />
        </button>
      </div>
    </article>
  );
}
