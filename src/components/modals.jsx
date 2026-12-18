import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { useLang } from '../i18n/LangContext.jsx';
import { levels } from '../data/courses.js';

export function LoginModal() {
  const navigate = useNavigate();
  const { closeModal } = useApp();
  const { t } = useLang();
  const open = (path) => {
    closeModal();
    navigate(path);
  };
  // Replace these two buttons with your real sign-in form.
  return (
    <>
      <h2>{t('Welcome to Everything Practically')}</h2>
      <p>{t("Accounts aren't connected in this preview, so pick a dashboard to open.")}</p>
      <button className="btn" onClick={() => open('/dashboard')}>{t('Continue as Student')}</button>
      <button className="btn alt" onClick={() => open('/admin')}>{t('Continue as Admin')}</button>
      <p className="m-alt">{t('New student?')} <button className="s-link" onClick={() => open('/register')}>{t('Create an account')}</button></p>
    </>
  );
}

export function CourseModal({ course }) {
  const navigate = useNavigate();
  const { closeModal, enroll } = useApp();
  const { t } = useLang();
  const onEnroll = () => {
    closeModal();
    enroll(course);
    navigate('/dashboard/courses');
  };
  return (
    <>
      <div className="im" style={{ backgroundImage: `url(/img/${course.image})` }} />
      <h2>{t(course.title)}</h2>
      <p>{t(course.description)}</p>
      <div className="tags">
        <span>{t(course.category)}</span>
        <span>{t(course.level)}</span>
        {course.rating && <span>★ {course.rating}</span>}
        {course.rating && <span>{t('{n} students', { n: course.students })}</span>}
      </div>
      <button className="btn" onClick={onEnroll}>{t('Enroll Now')}</button>
    </>
  );
}

const faqs = [
  ['How do I find a course?', 'Open Courses, then search by keyword or filter by category and level.'],
  ['Where can I see my progress?', 'Your student dashboard shows overall progress and how far you are in each course.'],
  ['Can I learn on my phone?', 'Yes. Every page adapts to phones, tablets and computers.'],
  ['How do I get help?', 'Use the form on the Contact page or email support@deliciouslyinteractive.com.'],
];

export function FaqModal() {
  const { t } = useLang();
  return (
    <>
      <h2 style={{ marginBottom: 12 }}>{t('Frequently Asked Questions')}</h2>
      {faqs.map(([question, answer]) => (
        <details key={question}>
          <summary>{t(question)}</summary>
          <p>{t(answer)}</p>
        </details>
      ))}
    </>
  );
}

const readForm = (event) => {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget));
};

export function AddCourseModal() {
  const { courses, addCourse, closeModal } = useApp();
  const { t } = useLang();
  const categories = [...new Set(courses.map((c) => c.category))];
  const onSubmit = (event) => {
    addCourse(readForm(event));
    closeModal();
  };
  return (
    <>
      <h2>{t('Add Course')}</h2>
      <form onSubmit={onSubmit}>
        <label>{t('Course title')}<input name="title" required /></label>
        <label>{t('Short description')}<input name="description" required /></label>
        {/* Optional: shown instead of the title and description when the site is in Sinhala */}
        <label>{t('Sinhala title (optional)')}<input name="titleSi" lang="si" placeholder="උදා: ඡායාරූප සංස්කරණය" /></label>
        <label>{t('Sinhala description (optional)')}<input name="descriptionSi" lang="si" /></label>
        <label>{t('Category')}<select name="category">{categories.map((c) => <option key={c} value={c}>{t(c)}</option>)}</select></label>
        <label>{t('Level')}<select name="level">{levels.map((l) => <option key={l} value={l}>{t(l)}</option>)}</select></label>
        <button className="btn">{t('Create Course')}</button>
      </form>
    </>
  );
}

export function AddStudentModal() {
  const { courses, addStudent, closeModal } = useApp();
  const { t } = useLang();
  const onSubmit = (event) => {
    addStudent(readForm(event));
    closeModal();
  };
  return (
    <>
      <h2>{t('Add Student')}</h2>
      <form onSubmit={onSubmit}>
        <label>{t('Full name')}<input name="name" required /></label>
        <label>{t('Course')}<select name="course">{courses.map((c) => <option key={c.id} value={c.title}>{t(c.title)}</option>)}</select></label>
        <button className="btn">{t('Add Student')}</button>
      </form>
    </>
  );
}

