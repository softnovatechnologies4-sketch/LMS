import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import CourseCard from '../components/CourseCard.jsx';
import Hero from '../components/Hero.jsx';
import Icon from '../components/Icon.jsx';
import { LoginModal } from '../components/modals.jsx';
import { useApp } from '../context/AppContext.jsx';
import { levels } from '../data/courses.js';

export default function Courses() {
  const { courses, openModal } = useApp();
  const { state } = useLocation();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [level, setLevel] = useState('');
  const searchInput = useRef(null);
  const list = useRef(null);

  // The search icon in the header opens this page with focusSearch set.
  useEffect(() => {
    if (!state?.focusSearch) return;
    searchInput.current.scrollIntoView({ block: 'center' });
    searchInput.current.focus({ preventScroll: true });
  }, [state?.focusSearch]);

  const categories = [...new Set(courses.map((c) => c.category))];
  const results = courses.filter(
    (c) =>
      (!category || c.category === category) &&
      (!level || c.level === level) &&
      `${c.title} ${c.description} ${c.category}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const showList = () => list.current.scrollIntoView();

  return (
    <main className="pg">
      <Hero art="courses" pill="Our Courses" title={<>Explore Our<br />Courses</>} button="Browse All Courses" onButton={showList}>
        Learn new skills with our curated <br />video courses.
      </Hero>
      <div className="in">
        <form className="filt" onSubmit={(e) => { e.preventDefault(); showList(); }}>
          <label>
            <Icon name="search" />
            <input ref={searchInput} type="search" placeholder="Search courses..." aria-label="Search courses" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <label>
            <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All Categories</option>
              {categories.map((c) => <option key={c}>{c}</option>)}
            </select>
            <Icon name="chevron" />
          </label>
          <label>
            <select aria-label="Level" value={level} onChange={(e) => setLevel(e.target.value)}>
              <option value="">All Levels</option>
              {levels.map((l) => <option key={l}>{l}</option>)}
            </select>
            <Icon name="chevron" />
          </label>
          <button className="btn">Search</button>
        </form>

        <div className="ph" ref={list}><h2>Popular Courses</h2><p>Start learning with our most popular courses</p></div>
        <div className="grid">
          {results.map((c) => <CourseCard key={c.id} course={c} />)}
          {results.length === 0 && <p className="none">No courses match. Try another word or category.</p>}
        </div>

        <section className="ban ready">
          <h2>Ready to Start Learning?</h2>
          <p>Join our platform today and unlock your potential.</p>
          <button className="btn" onClick={() => openModal(<LoginModal />)}>Sign Up Free <Icon name="arrow" /></button>
        </section>
      </div>
    </main>
  );
}
