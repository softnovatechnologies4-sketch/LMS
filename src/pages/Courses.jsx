import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import CourseCard from '../components/CourseCard.jsx';
import Icon from '../components/Icon.jsx';
import { useApp } from '../context/AppContext.jsx';
import { categoryImage } from '../data/courses.js';
import { useLang } from '../i18n/LangContext.jsx';
import { setPageMeta } from '../lib/pageMeta.js';

// The admin's categories, each with its courses. Courses whose category is not on the list
// (for example one that was renamed) are collected under "Other courses".
function useCatalog() {
  const { courses, categories } = useApp();
  const known = new Set(categories.map((c) => c.name));
  const groups = categories.map((c) => ({ ...c, courses: courses.filter((x) => x.category === c.name) }));
  const others = courses.filter((x) => !known.has(x.category));
  if (others.length) groups.push({ id: 'other', name: 'Other courses', image: '', courses: others });
  return groups;
}

const countText = (t, n) => (n === 0 ? t('Coming soon') : n === 1 ? t('1 course') : t('{n} courses', { n }));

function CategoryCard({ group }) {
  const { t } = useLang();
  const to = `/courses/${group.id}`;
  return (
    <article className="s-course s-reveal cat-card">
      <Link className="s-course__media" to={to} tabIndex={-1} aria-hidden="true">
        <img src={categoryImage(group, group.courses)} alt="" loading="lazy" />
      </Link>
      <div className="s-course__body">
        <h3>{t(group.name)}</h3>
        <p>{countText(t, group.courses.length)}</p>
        <Link className="s-course__cta" to={to} aria-label={t('View {title}', { title: t(group.name) })}>
          {t('View courses')} <Icon name="arrow" />
        </Link>
      </div>
    </article>
  );
}

function JoinBanner() {
  const { t } = useLang();
  return (
    <section className="s-wrap c-join s-reveal">
      <img src="/img/photo-books.webp" alt="" loading="lazy" />
      <div>
        <h2>{t('Not sure where to start?')}</h2>
        <p>{t('Create a free account and every course you open is saved to your dashboard.')}</p>
        <Link className="s-btn s-btn--primary" to="/register">{t('Sign up free')} <Icon name="arrow" /></Link>
      </div>
    </section>
  );
}

// Courses page: a photo hero with search, then one card per category. Typing in the search
// shows the matching courses from every category instead.
export default function Courses() {
  const { courses, coursesReady, categoriesReady } = useApp();
  const { t, lang } = useLang();
  const { state } = useLocation();
  const groups = useCatalog();
  const [query, setQuery] = useState('');
  const searchInput = useRef(null);
  const list = useRef(null);

  // The search icon in the header opens this page with focusSearch set.
  useEffect(() => {
    if (!state?.focusSearch) return;
    searchInput.current.focus({ preventScroll: true });
  }, [state?.focusSearch]);

  const words = query.trim().toLowerCase();
  const results = words
    ? courses.filter((c) => `${c.title} ${c.description} ${c.category} ${t(c.title)} ${t(c.description)} ${t(c.category)}`.toLowerCase().includes(words))
    : [];
  const showList = () => list.current.scrollIntoView({ behavior: 'smooth' });
  const ready = coursesReady && categoriesReady;

  return (
    <main className="s-main">
      <section className="c-hero">
        <img className="c-hero__bg" src="/img/photo-team-desk.webp" alt="" />
        <div className="s-wrap">
          <div className="c-hero__text">
            <span className="s-eyebrow s-eyebrow--dark">{t('Course catalogue')}</span>
            <h1>{lang === 'si' ? <>ඔබේ ඊළඟ <em>පාඨමාලාව</em> සොයාගන්න</> : <>Find your next <em>course</em></>}</h1>
            <p>{t('Pick a category to see its courses, or search by topic.')}</p>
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
          {words ? (
            <>
              <div className="c-toolbar">
                <p className="s-count" role="status">
                  {lang === 'si' ? <>සොයාගත් පාඨමාලා: <b>{results.length}</b></> : <>Found <b>{results.length}</b> {results.length === 1 ? 'course' : 'courses'}</>}
                  <button className="s-link" onClick={() => setQuery('')}>{t('Clear search')}</button>
                </p>
              </div>
              <div className="s-grid">
                {results.map((c) => <CourseCard key={c.id} course={c} />)}
              </div>
              {results.length === 0 && <p className="s-empty">{t('No courses match. Try another word.')}</p>}
            </>
          ) : (
            <>
              <div className="c-toolbar">
                <h2 className="cat-title">{t('Categories')}</h2>
              </div>
              <div className="s-grid">
                {groups.map((g) => <CategoryCard key={g.id} group={g} />)}
              </div>
              {groups.length === 0 && <p className="s-empty">{t(ready ? 'No courses yet. Please check back soon.' : 'Loading courses...')}</p>}
            </>
          )}
        </div>
      </section>

      <JoinBanner />
    </main>
  );
}

// One category: its picture and name on top, then its courses.
export function CategoryCourses() {
  const { id } = useParams();
  const { coursesReady, categoriesReady } = useApp();
  const { t } = useLang();
  const group = useCatalog().find((g) => g.id === id);
  const name = group?.name;
  const count = group?.courses.length ?? 0;

  useEffect(() => {
    if (!name) return;
    setPageMeta({
      title: `${name} Courses Online | Everything Practically`,
      description: `${count} beginner-friendly ${name} video course${count === 1 ? '' : 's'} from Everything Practically. Learn step by step, anytime, and track your progress.`,
      path: `/courses/${id}`,
    });
  }, [id, name, count]);

  if (!group) {
    if (coursesReady && categoriesReady) return <Navigate to="/courses" replace />;
    return <main className="s-main"><p className="s-empty cat-wait">{t('Loading courses...')}</p></main>;
  }
  return (
    <main className="s-main">
      <section className="c-hero c-hero--cat">
        <img className="c-hero__bg" src={categoryImage(group, group.courses)} alt="" />
        <div className="s-wrap">
          <div className="c-hero__text">
            <Link className="cat-back" to="/courses"><Icon name="arrow" /> {t('All categories')}</Link>
            <h1>{t(group.name)}</h1>
            <p>{countText(t, group.courses.length)}</p>
          </div>
        </div>
      </section>

      <section className="c-catalog">
        <div className="s-wrap">
          <div className="s-grid">
            {group.courses.map((c) => <CourseCard key={c.id} course={c} />)}
          </div>
          {group.courses.length === 0 && <p className="s-empty">{t('No courses in this category yet. Please check back soon.')}</p>}
        </div>
      </section>

      <JoinBanner />
    </main>
  );
}
