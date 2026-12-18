import { Link, useOutletContext } from 'react-router-dom';
import { matches, ProgressBar } from '../../components/dashboardParts.jsx';
import Icon from '../../components/Icon.jsx';
import { useApp } from '../../context/AppContext.jsx';
import MyCourseGrid from './MyCourseGrid.jsx';

export default function StudentHome() {
  const { query } = useOutletContext();
  const { myCourses, activity } = useApp();
  const shown = query ? myCourses.filter((c) => matches(query, c.title)) : myCourses.slice(0, 4);

  return (
    <div className="sg">
      <section className="wel">
        <p>Welcome back, <b>Nisal!</b> 👋</p>
        <h1>Continue <span>Your Learning Journey</span></h1>
        <p>Explore your courses, watch videos and achieve your goals.</p>
        <Link className="btn" to="/dashboard/courses">Go to My Courses <Icon name="arrow" /></Link>
      </section>

      <section className="card prog">
        <h2>Your Learning Progress</h2>
        <div className="o">
          <div><p>Overall Progress</p><b>68%</b></div>
          <img src="/img/trophy.webp" alt="" />
        </div>
        <ProgressBar value={68} />
        <div className="s">
          <div><b>4 / 6</b><span>Courses Completed</span></div>
          <div><b>12h 30m</b><span>Learning Time</span></div>
        </div>
      </section>

      <section className="mc">
        <div className="mch">
          <i><Icon name="cap" /></i>
          <div><h2>My Courses</h2><p>Continue where you left off</p></div>
          <Link className="lk" to="/dashboard/courses">View All Courses <Icon name="arrow" /></Link>
        </div>
        <MyCourseGrid courses={shown} />
      </section>

      <section className="card act">
        <header>
          <Icon name="bolt" />
          <h2>Recent Activity</h2>
          <Link className="lk" to="/dashboard/activity">View All <Icon name="arrow" /></Link>
        </header>
        {activity.slice(0, 3).map((a) => (
          <div className="r" key={a.id}>
            <i className={a.icon === 'check' ? 'g' : ''}><Icon name={a.icon} /></i>
            <span>{a.text}<small>{a.time}</small></span>
          </div>
        ))}
      </section>
    </div>
  );
}
