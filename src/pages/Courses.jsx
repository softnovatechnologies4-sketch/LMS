import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import CourseCard from '../components/CourseCard.jsx';
import Icon from '../components/Icon.jsx';
import { useApp } from '../context/AppContext.jsx';
import { levels } from '../data/courses.js';
import { useLang } from '../i18n/LangContext.jsx';

// Courses page: a photo hero with search, then the filterable catalogue.
export default function Courses() {
  const { courses, coursesReady, categories: managed } = useApp();
  const { t, lang } = useLang();
  const { state } = useLocation();
  const [query, setQuery] = useState('');
  const [params] = useSearchParams();
  const [category, setCategory] = useState(params.get('category') ?? '');
  const [level, setLevel] = useState('');
  const searchInput = useRef(null);
  const list = useRef(null);

  // The search icon in the header opens this page with focusSearch set.
  useEffect(() => {
    if (!state?.focusSearch) return;
    searchInput.current.focus({ preventScroll: true });
  }, [state?.focusSearch]);

  // A footer link like /courses?category=Trading picks that category and shows the list.
  const linked = params.get('category');
  useEffect(() => {
    if (!linked) return;
    setCategory(linked);
    list.current?.scrollIntoView({ behavior: 'smooth' });
  }, [linked]);

  // The admin's categories; until there are any, the ones the courses use.
  const categories = managed.length ? managed.map((c) => c.name) : [...new Set(courses.map((c) => c.category))];
  const results = courses.filter(
    (c) =>
      (!category || c.category === category) &&
      (!level || c.level === level) &&
      `${c.title} ${c.description} ${c.category} ${t(c.title)} ${t(c.description)} ${t(c.category)}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const showList = () => list.current.scrollIntoView({ behavior: 'smooth' });
  const clear = () => { setQuery(''); setCategory(''); setLevel(''); };

  return (
    <main className="s-main">
      <section className="c-hero">
        <img className="c-hero__bg" src="/img/photo-team-desk.webp" alt="" />
        <div className="s-wrap">
          <div className="c-hero__text">
            <span className="s-eyebrow s-eyebrow--dark">{t('Course catalogue')}</span>
            <h1>{lang === 'si' ? <>ඔබේ ඊළඟ <em>පාඨමාලාව</em> සොයාගන්න</> : <>Find your next <em>course</em></>}</h1>
            <p>{t('Search by topic or skill, then filter by level to find the right fit.')}</p>
            <form className="c-search" onSubmit={(e) => { e.preventDefault(); showList(); }}>
              <Icon name="search" />
              <input ref={searchInput} type="search" placeholder={t('What do you want to learn?')} aria-label={t('Search courses')} value={query} onChange={(e) => setQuery(e.target.value)} />
              <button className="s-btn s-btn--primary">{t('Search')}</button>
            </form>
          </div>
        </div>
      </section>

      <section className="c-catalog" ref={list}>
        <div className="s-wrap">
          <div className="c-toolbar">
            <p className="s-count" role="status">
              {lang === 'si'
                ? <>පෙන්වන පාඨමාලා: <b>{results.length}</b> / {courses.length}</>
                : <>Showing <b>{results.length}</b> of {courses.length} courses</>}
              {(query || category || level) && <button className="s-link" onClick={clear}>{t('Clear filters')}</button>}
            </p>
            <div className="c-filters">
              <label className="s-field c-level">
                <select aria-label={t('Category')} value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="">{t('All categories')}</option>
                  {categories.map((c) => <option key={c} value={c}>{t(c)}</option>)}
                </select>
                <Icon name="chevron" className="s-field__chev" />
              </label>
              <label className="s-field c-level">
                <select aria-label={t('Level')} value={level} onChange={(e) => setLevel(e.target.value)}>
                  <option value="">{t('All levels')}</option>
                  {levels.map((l) => <option key={l} value={l}>{t(l)}</option>)}
                </select>
                <Icon name="chevron" className="s-field__chev" />
              </label>
            </div>
          </div>
          <div className="s-grid">
            {results.map((c) => <CourseCard key={c.id} course={c} />)}
          </div>
          {results.length === 0 && (
            <p className="s-empty">
              {t(!coursesReady ? 'Loading courses...' : courses.length ? 'No courses match. Try another word or category.' : 'No courses yet. Please check back soon.')}
            </p>
          )}
        </div>
      </section>

      <section className="s-wrap c-join s-reveal">
        <img src="/img/photo-books.webp" alt="" loading="lazy" />
        <div>
          <h2>{t('Not sure where to start?')}</h2>
          <p>{t('Create a free account and every course you open is saved to your dashboard.')}</p>
          <Link className="s-btn s-btn--primary" to="/register">{t('Sign up free')} <Icon name="arrow" /></Link>
        </div>
      </section>
    </main>
  );
}
