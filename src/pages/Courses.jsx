import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import CourseCard from '../components/CourseCard.jsx';
import Icon from '../components/Icon.jsx';
import { useApp } from '../context/AppContext.jsx';
import { levels } from '../data/courses.js';

// Courses page: a photo hero with search, then the filterable catalogue.
export default function Courses() {
  const { courses } = useApp();
  const { state } = useLocation();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [level, setLevel] = useState('');
  const searchInput = useRef(null);
  const list = useRef(null);

  // The search icon in the header opens this page with focusSearch set.
  useEffect(() => {
    if (!state?.focusSearch) return;
    searchInput.current.focus({ preventScroll: true });
  }, [state?.focusSearch]);

  const categories = [...new Set(courses.map((c) => c.category))];
  const results = courses.filter(
    (c) =>
      (!category || c.category === category) &&
      (!level || c.level === level) &&
      `${c.title} ${c.description} ${c.category}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const showList = () => list.current.scrollIntoView({ behavior: 'smooth' });
  const clear = () => { setQuery(''); setCategory(''); setLevel(''); };

  return (
    <main className="s-main">
      <section className="c-hero">
        <img className="c-hero__bg" src="/img/photo-team-desk.webp" alt="" />
        <div className="s-wrap">
          <div className="c-hero__text">
            <span className="s-eyebrow s-eyebrow--dark">Course catalogue</span>
            <h1>Find your next <em>course</em></h1>
            <p>Search by topic or skill, then filter by level to find the right fit.</p>
            <form className="c-search" onSubmit={(e) => { e.preventDefault(); showList(); }}>
              <Icon name="search" />
              <input ref={searchInput} type="search" placeholder="What do you want to learn?" aria-label="Search courses" value={query} onChange={(e) => setQuery(e.target.value)} />
              <button className="s-btn s-btn--primary">Search</button>
            </form>
          </div>
        </div>
      </section>

      <section className="c-catalog" ref={list}>
        <div className="s-wrap">
          <div className="c-toolbar">
            <p className="s-count" role="status">
              Showing <b>{results.length}</b> of {courses.length} courses
              {(query || category || level) && <button className="s-link" onClick={clear}>Clear filters</button>}
            </p>
            <div className="c-filters">
              <label className="s-field c-level">
                <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="">All categories</option>
                  {categories.map((c) => <option key={c}>{c}</option>)}
                </select>
                <Icon name="chevron" className="s-field__chev" />
              </label>
              <label className="s-field c-level">
                <select aria-label="Level" value={level} onChange={(e) => setLevel(e.target.value)}>
                  <option value="">All levels</option>
                  {levels.map((l) => <option key={l}>{l}</option>)}
                </select>
                <Icon name="chevron" className="s-field__chev" />
              </label>
            </div>
          </div>
          <div className="s-grid">
            {results.map((c) => <CourseCard key={c.id} course={c} />)}
          </div>
          {results.length === 0 && <p className="s-empty">No courses match. Try another word or category.</p>}
        </div>
      </section>

      <section className="s-wrap c-join s-reveal">
        <img src="/img/photo-books.webp" alt="" loading="lazy" />
        <div>
          <h2>Not sure where to start?</h2>
          <p>Create a free account and every course you open is saved to your dashboard.</p>
          <Link className="s-btn s-btn--primary" to="/register">Sign up free <Icon name="arrow" /></Link>
        </div>
      </section>
    </main>
  );
}
