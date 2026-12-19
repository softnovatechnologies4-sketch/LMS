import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { useLang } from '../i18n/LangContext.jsx';
import { courseImage, levels } from '../data/courses.js';
import Icon from './Icon.jsx';
import { PaymentDrawer } from './payments.jsx';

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
  const { closeModal, openDrawer, student, requestAccess } = useApp();
  const { t } = useLang();
  // Only the admin can open a course for a student; students can ask for it here.
  const hasAccess = student.access.includes(course.id);
  const onClick = () => {
    closeModal();
    if (hasAccess) navigate('/dashboard/courses');
    else requestAccess(course);
  };
  return (
    <>
      <div className="im" style={{ backgroundImage: `url(${courseImage(course)})` }} />
      <h2>{t(course.title)}</h2>
      <p>{t(course.description)}</p>
      <div className="tags">
        <span>{t(course.category)}</span>
        <span>{t(course.level)}</span>
        {course.rating && <span>★ {course.rating}</span>}
        {course.rating && <span>{t('{n} students', { n: course.students })}</span>}
      </div>
      {!hasAccess && <p className="m-lock"><Icon name="lock" />{t('The admin gives access to course videos. Ask for access and you will see it in your dashboard.')}</p>}
      {hasAccess ? (
        <button className="btn" onClick={onClick}>{t('Go to my courses')}</button>
      ) : (
        <div className="m-acts">
          <button className="btn" onClick={() => openDrawer(<PaymentDrawer courseId={course.id} />)}><Icon name="upload" />{t('Upload payment slip')}</button>
          <button className="btn alt" onClick={onClick}>{t('Request access')}</button>
        </div>
      )}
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

// "1:05:09" or "4:09" from a number of seconds
const clock = (sec) => {
  const s = Math.round(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const pad = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
};
const megabytes = (bytes) => `${(bytes / 1048576).toFixed(1)} MB`;

// A picked file plus a link the browser can show it from.
function useFile() {
  const [file, setFile] = useState(null);
  const pick = (next) => {
    if (file) URL.revokeObjectURL(file.url);
    setFile(next ? { raw: next, url: URL.createObjectURL(next) } : null);
  };
  return [file, pick];
}

// Side panel for adding a course: 1. thumbnail, 2. video (opens once a thumbnail is in), 3. details.
export function AddCourseDrawer() {
  const { courses, addCourse, closeModal } = useApp();
  const { t } = useLang();
  const [thumb, setThumb] = useFile();
  const [video, setVideo] = useFile();
  const [duration, setDuration] = useState('');
  const categories = [...new Set(courses.map((c) => c.category))];
  const ready = thumb && video;

  const pickVideo = (file) => { setDuration(''); setVideo(file); };
  const onSubmit = (event) => {
    if (!ready) { event.preventDefault(); return; }
    // The links stay alive after the panel closes, because the new course now uses them.
    addCourse({ ...readForm(event), thumbFile: thumb.raw, videoFile: video.raw, thumb: thumb.url, video: video.url, duration });
    closeModal();
  };

  return (
    <form className="dw" onSubmit={onSubmit}>
      <header className="dw__head">
        <h2>{t('Add new course')}</h2>
        <p>{t('Add the thumbnail first, then upload the video.')}</p>
      </header>

      <div className="dw__body">
        <section className="dw__step">
          <h3><i>1</i>{t('Thumbnail')}</h3>
          {thumb ? (
            <div className="up up--done">
              <img src={thumb.url} alt="" />
              <div className="up__bar">
                <span>{thumb.raw.name}</span>
                <label className="up__change">{t('Change')}<input type="file" accept="image/*" onChange={(e) => e.target.files[0] && setThumb(e.target.files[0])} /></label>
              </div>
            </div>
          ) : (
            <label className="up">
              <input type="file" accept="image/*" onChange={(e) => setThumb(e.target.files[0])} />
              <span className="up__icon"><Icon name="image" /></span>
              <b>{t('Choose a thumbnail')}</b>
              <small>{t('JPG or PNG, 16:9 looks best')}</small>
            </label>
          )}
        </section>

        <section className={`dw__step${thumb ? '' : ' is-locked'}`}>
          <h3><i>2</i>{t('Video')}</h3>
          {video ? (
            <div className="up up--done">
              <video src={video.url} poster={thumb?.url} controls preload="metadata" onLoadedMetadata={(e) => setDuration(clock(e.currentTarget.duration))} />
              <div className="up__bar">
                <span>{video.raw.name} · {megabytes(video.raw.size)}{duration && ` · ${duration}`}</span>
                <label className="up__change">{t('Change')}<input type="file" accept="video/*" onChange={(e) => e.target.files[0] && pickVideo(e.target.files[0])} /></label>
              </div>
            </div>
          ) : (
            <label className="up" aria-disabled={!thumb}>
              <input type="file" accept="video/*" disabled={!thumb} onChange={(e) => pickVideo(e.target.files[0])} />
              <span className="up__icon"><Icon name="upload" /></span>
              <b>{thumb ? t('Choose a video') : t('Add a thumbnail first')}</b>
              <small>{t('MP4, WebM or MOV')}</small>
            </label>
          )}
        </section>

        <section className="dw__step">
          <h3><i>3</i>{t('Course details')}</h3>
          <label>{t('Course title')}<input name="title" required /></label>
          <label>{t('Short description')}<input name="description" required /></label>
          {/* Optional: shown instead of the title and description when the site is in Sinhala */}
          <label>{t('Sinhala title (optional)')}<input name="titleSi" lang="si" placeholder="උදා: ඡායාරූප සංස්කරණය" /></label>
          <label>{t('Sinhala description (optional)')}<input name="descriptionSi" lang="si" /></label>
          <div className="dw__row">
            <label>{t('Category')}<select name="category">{categories.map((c) => <option key={c} value={c}>{t(c)}</option>)}</select></label>
            <label>{t('Level')}<select name="level">{levels.map((l) => <option key={l} value={l}>{t(l)}</option>)}</select></label>
          </div>
          <p className="dw__note">{t('This preview keeps files only until the page is reloaded.')}</p>
        </section>
      </div>

      <footer className="dw__foot">
        {!ready && <small>{t('Add a thumbnail and a video to publish.')}</small>}
        <div>
          <button type="button" className="btn alt" onClick={closeModal}>{t('Cancel')}</button>
          <button className="btn" disabled={!ready}>{t('Publish course')}</button>
        </div>
      </footer>
    </form>
  );
}

// Plays a course video; courses with no video show their thumbnail instead.
export function VideoModal({ course }) {
  const { t } = useLang();
  return (
    <div className="vm">
      {course.video
        ? <video src={course.video} poster={courseImage(course)} controls autoPlay />
        : <div className="vm__none" style={{ backgroundImage: `url(${courseImage(course)})` }}><span>{t('No video uploaded yet.')}</span></div>}
      <h2>{t(course.title)}</h2>
      <p>{t(course.category)} · {t(course.level)}{course.duration && ` · ${course.duration}`}</p>
    </div>
  );
}
