import { useNavigate } from 'react-router-dom';
import CourseCard from '../components/CourseCard.jsx';
import Features from '../components/Features.jsx';
import Hero from '../components/Hero.jsx';
import JoinBanner from '../components/JoinBanner.jsx';
import { useApp } from '../context/AppContext.jsx';

export default function Home() {
  const navigate = useNavigate();
  const { courses } = useApp();
  return (
    <main className="pg">
      <Hero art="courses" pill="Welcome" title={<>Deliciously<br /><b>Interactive</b></>} button="Explore Courses" onButton={() => navigate('/courses')}>
        Learn. Watch. Grow. Curated video <br />courses for every learner.
      </Hero>
      <div className="in">
        <Features style={{ paddingTop: 'calc(18 * var(--u))' }} />
        <div className="ph"><h2>Popular Courses</h2><p>Start learning with our most popular courses</p></div>
        <div className="grid">{courses.slice(0, 4).map((c) => <CourseCard key={c.id} course={c} />)}</div>
        <JoinBanner />
      </div>
    </main>
  );
}
