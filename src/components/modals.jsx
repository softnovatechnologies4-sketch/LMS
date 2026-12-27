import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { useLang } from '../i18n/LangContext.jsx';
import { courseImage } from '../data/courses.js';
import { checkFile, MAX_IMAGE_MB, MAX_SOURCE_GB } from '../lib/cloudinary.js';
import Icon from './Icon.jsx';
import { PaymentDrawer } from './payments.jsx';
import { RequestDrawer } from './requests.jsx';
import ProfileDrawer from './ProfileDrawer.jsx';
import { faqs } from '../seo.js';

// Log in with email and password, or ask for a password reset email.
export function LoginModal() {
  const navigate = useNavigate();
  const { closeModal, login, resetPassword } = useApp();
  const { t } = useLang();
  const [mode, setMode] = useState('login');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');

  const open = (path) => {
    closeModal();
    navigate(path);
  };
  const onLogin = async (event) => {
    event.preventDefault();
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const problem = await login(form.get('email').trim(), form.get('password'));
    setBusy(false);
    if (problem) setError(problem);
    else open('/dashboard'); // admins are sent on to /admin
  };
  const onReset = async (event) => {
    event.preventDefault();
    setBusy(true);
    if (await resetPassword(email.trim())) closeModal();
    setBusy(false);
  };

  if (mode === 'reset') {
    return (
      <form onSubmit={onReset}>
        <h2>{t('Reset your password')}</h2>
        <p>{t('Enter your email and we will send you a link to choose a new password.')}</p>
        <label>{t('Email address')}<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <button className="btn" disabled={busy}>{t(busy ? 'Sending...' : 'Send reset link')}</button>
        <p className="m-alt"><button type="button" className="s-link" onClick={() => setMode('login')}>{t('Back to log in')}</button></p>
      </form>
    );
  }
  return (
    <form onSubmit={onLogin}>
      <h2>{t('Welcome to Everything Practically')}</h2>
      <p>{t('Log in to watch your courses.')}</p>
      <label>{t('Email address')}<input name="email" type="email" required autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} /></label>
      <label>{t('Password')}<input name="password" type="password" required autoComplete="current-password" onChange={() => setError('')} /></label>
      {error && <p className="m-error" role="alert">{t(error)}</p>}
      <button className="btn" disabled={busy}>{t(busy ? 'Logging in...' : 'Log in')}</button>
      <p className="m-alt">
        <button type="button" className="s-link" onClick={() => setMode('reset')}>{t('Forgot password?')}</button>
        {' · '}{t('New student?')} <button type="button" className="s-link" onClick={() => open('/register')}>{t('Create an account')}</button>
      </p>
    </form>
  );
}

export function CourseModal({ course }) {
  const navigate = useNavigate();
  const { closeModal, openModal, openDrawer, student, isAdmin, myRequests } = useApp();
  const { t } = useLang();
  // Only the admin can open a course for a student; students can ask for it here.
  const hasAccess = !!student?.access.includes(course.id);
  const asked = myRequests.some((r) => r.courseId === course.id && r.status === 'pending');
  const go = (path, state) => {
    closeModal();
    navigate(path, { state });
  };
  if (!student && !isAdmin) {
    return (
      <>
        <h2>{t(course.title)}</h2>
        <p>{t('Create a free account first to view this course.')}</p>
        <button className="btn" onClick={() => go('/register', { courseId: course.id })}>{t('Sign up')}</button>
        <p className="m-alt">{t('Already have an account?')} <button className="s-link" onClick={() => openModal(<LoginModal />)}>{t('Log in')}</button></p>
      </>
    );
  }
  return (
    <>
      <div className="im" style={{ backgroundImage: `url(${courseImage(course)})` }} />
      <h2>{t(course.title)}</h2>
      <p>{t(course.description)}</p>
      <div className="tags">
        <span>{t(course.category)}</span>
        {course.duration && <span>{course.duration}</span>}
        {course.enrolled > 0 && <span>{t('{n} students', { n: course.enrolled })}</span>}
      </div>
      {isAdmin ? (
        <button className="btn" onClick={() => go('/admin/courses')}>{t('Open in admin')}</button>
      ) : hasAccess ? (
        <button className="btn" onClick={() => go('/dashboard/courses')}>{t('Go to my courses')}</button>
      ) : (
        <>
          <p className="m-lock"><Icon name="lock" />{t('The admin gives access to course videos. Ask for access and you will see it in your dashboard.')}</p>
          <div className="m-acts">
            <button className="btn" disabled={asked} onClick={() => openDrawer(<RequestDrawer course={course} />)}>{t(asked ? 'Request sent' : 'Request access')}</button>
            <button className="btn alt" onClick={() => openDrawer(<PaymentDrawer courseId={course.id} />)}><Icon name="upload" />{t('Upload payment slip')}</button>
          </div>
        </>
      )}
    </>
  );
}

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

// Asks before something is deleted.
export function ConfirmModal({ title, text, action, onConfirm }) {
  const { closeModal } = useApp();
  const { t } = useLang();
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    setBusy(true);
    await onConfirm();
    closeModal();
  };
  return (
    <>
      <h2>{title}</h2>
      <p>{text}</p>
      <div className="m-acts">
        <button className="btn btn--danger" disabled={busy} onClick={confirm}>{action}</button>
        <button className="btn alt" disabled={busy} onClick={closeModal}>{t('Cancel')}</button>
      </div>
    </>
  );
}

// "1:05:09" or "4:09" from a number of seconds
export const clock = (sec) => {
  const s = Math.round(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const pad = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
};
const megabytes = (bytes) => `${(bytes / 1048576).toFixed(1)} MB`;

// A picked file plus a link the browser can show it from. Too-big files are refused with a message.
export function useFile(kind) {
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const pick = (next) => {
    if (!next) return;
    const problem = checkFile(next, kind);
    setError(problem ?? '');
    if (problem) return;
    if (file) URL.revokeObjectURL(file.url);
    setFile({ raw: next, url: URL.createObjectURL(next) });
  };
  useEffect(() => () => file && URL.revokeObjectURL(file.url), [file]);
  const clear = () => setFile(null);
  return [file, pick, error, clear];
}

function UploadBar({ label, percent }) {
  return (
    <div className="upl" role="progressbar" aria-label={label} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
      <span>{label}</span><b>{percent}%</b>
      <i><i style={{ width: `${percent}%` }} /></i>
    </div>
  );
}

// Side panel to add a course (thumbnail, then video, then details) or edit one (`course` given).
// When editing, new files are optional and replace the old ones.
export function CourseDrawer({ course }) {
  const { categories: managed, saveCourse, closeModal } = useApp();
  const { t } = useLang();
  const editing = !!course;
  const [thumb, setThumb, thumbError] = useFile('image');
  const [video, setVideo, videoError] = useFile('video');
  const [duration, setDuration] = useState(course?.duration ?? '');
  const [progress, setProgress] = useState(null); // { thumb, video } while uploading
  // The admin's categories (Admin -> Categories), plus this course's own if it was removed since.
  const categories = [...new Set([...managed.map((c) => c.name), ...(course?.category ? [course.category] : [])])];
  const shownThumb = thumb?.url ?? (editing ? courseImage(course) : null);
  const ready = editing || (thumb && video);
  const busy = progress !== null;

  const pickVideo = (file) => { setDuration(''); setVideo(file); };
  // Compressing a long video takes a while: warn before the page is closed or reloaded.
  useEffect(() => {
    if (!busy) return undefined;
    const stay = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', stay);
    return () => window.removeEventListener('beforeunload', stay);
  }, [busy]);
  const onSubmit = async (event) => {
    event.preventDefault();
    if (!ready || busy) return;
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const fields = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]));
    setProgress({ compress: null, thumb: thumb ? 0 : null, video: video ? 0 : null, protect: null });
    const ok = await saveCourse({
      id: course?.id,
      fields: { ...fields, duration },
      thumbFile: thumb?.raw,
      videoFile: video?.raw,
      onProgress: (part, p) => setProgress((now) => ({ ...now, [part]: p })),
    });
    if (ok) closeModal();
    else setProgress(null);
  };

  return (
    <form className="dw" onSubmit={onSubmit}>
      <header className="dw__head">
        <h2>{t(editing ? 'Edit course' : 'Add new course')}</h2>
        <p>{t(editing ? 'Change the details. Add a new file only if you want to replace it.' : 'Add the thumbnail first, then upload the video.')}</p>
      </header>

      <fieldset className="dw__body" disabled={busy}>
        <section className="dw__step">
          <h3><i>1</i>{t('Thumbnail')}</h3>
          {shownThumb ? (
            <div className="up up--done">
              <img src={shownThumb} alt="" />
              <div className="up__bar">
                <span>{thumb?.raw.name ?? t('Current thumbnail')}</span>
                <label className="up__change">{t('Change')}<input type="file" accept="image/*" onChange={(e) => setThumb(e.target.files[0])} /></label>
              </div>
            </div>
          ) : (
            <label className="up">
              <input type="file" accept="image/*" onChange={(e) => setThumb(e.target.files[0])} />
              <span className="up__icon"><Icon name="image" /></span>
              <b>{t('Choose a thumbnail')}</b>
              <small>{t('JPG or PNG, 16:9 looks best')} · {t('up to {n} MB', { n: MAX_IMAGE_MB })}</small>
            </label>
          )}
          {thumbError && <p className="up__err" role="alert">{t(thumbError, { n: MAX_IMAGE_MB })}</p>}
        </section>

        <section className={`dw__step${shownThumb ? '' : ' is-locked'}`}>
          <h3><i>2</i>{t('Video')}</h3>
          {video ? (
            <div className="up up--done">
              <video src={video.url} poster={shownThumb} controls preload="metadata" onLoadedMetadata={(e) => setDuration(clock(e.currentTarget.duration))} />
              <div className="up__bar">
                <span>{video.raw.name} · {megabytes(video.raw.size)}{duration && ` · ${duration}`}</span>
                <label className="up__change">{t('Change')}<input type="file" accept="video/*" onChange={(e) => pickVideo(e.target.files[0])} /></label>
              </div>
            </div>
          ) : (
            <label className="up" aria-disabled={!shownThumb}>
              <input type="file" accept="video/*" disabled={!shownThumb} onChange={(e) => pickVideo(e.target.files[0])} />
              <span className="up__icon"><Icon name="upload" /></span>
              <b>{!shownThumb ? t('Add a thumbnail first') : t(editing && course.hasVideo ? 'Replace the video' : 'Choose a video')}</b>
              <small>{t('MP4, WebM or MOV')} · {t('up to {n} GB', { n: MAX_SOURCE_GB })}</small>
              <small>{t('Big videos are uploaded in parts automatically.')}</small>
            </label>
          )}
          {videoError && <p className="up__err" role="alert">{t(videoError, { n: MAX_SOURCE_GB })}</p>}
        </section>

        <section className="dw__step">
          <h3><i>3</i>{t('Course details')}</h3>
          <label>{t('Course title')}<input name="title" required defaultValue={course?.title} /></label>
          <label>{t('Short description')}<input name="description" required defaultValue={course?.description} /></label>
          {/* Optional: shown instead of the title and description when the site is in Sinhala */}
          <label>{t('Sinhala title (optional)')}<input name="titleSi" lang="si" placeholder="උදා: ඡායාරූප සංස්කරණය" defaultValue={course?.titleSi} /></label>
          <label>{t('Sinhala description (optional)')}<input name="descriptionSi" lang="si" defaultValue={course?.descriptionSi} /></label>
          <label>
            {t('Category')}
            <select name="category" required defaultValue={course?.category ?? (categories.length === 1 ? categories[0] : '')}>
              <option value="" disabled>{t('Choose a category')}</option>
              {categories.map((c) => <option key={c} value={c}>{t(c)}</option>)}
            </select>
          </label>
          {categories.length === 0 && (
            <p className="up__err" role="alert">
              {t('There are no categories yet.')} <Link to="/admin/categories" onClick={closeModal}>{t('Add one under Categories')}</Link>
            </p>
          )}
        </section>
      </fieldset>

      <footer className="dw__foot">
        {busy ? (
          <div className="upl-list">
            {progress.compress !== null && <UploadBar label={t('Preparing the video')} percent={progress.compress} />}
            {progress.compress !== null && progress.compress < 100 && <small>{t('Long videos can take a while. Keep this page open.')}</small>}
            {progress.thumb !== null && <UploadBar label={t('Uploading thumbnail')} percent={progress.thumb} />}
            {progress.video !== null && <UploadBar label={t('Uploading video')} percent={progress.video} />}
            {progress.protect !== null && <UploadBar label={t('Protecting the video')} percent={progress.protect} />}
            {progress.compress === null && progress.thumb === null && progress.video === null && <small>{t('Saving...')}</small>}
          </div>
        ) : (
          !ready && <small>{t('Add a thumbnail and a video to publish.')}</small>
        )}
        <div>
          <button type="button" className="btn alt" onClick={closeModal} disabled={busy}>{t('Cancel')}</button>
          <button className="btn" disabled={!ready || busy}>{t(busy ? 'Saving...' : editing ? 'Save changes' : 'Publish course')}</button>
        </div>
      </footer>
    </form>
  );
}

// Plays a course video. The link is fetched only now, and Firestore gives it only to the admin
// and to students with access. Students continue where they stopped, and their progress is saved.
export function VideoModal({ course }) {
  const { t } = useLang();
  const { getVideo, makeAhead, saveProgress, countView, student, user, openDrawer, isAdmin } = useApp();
  // The watermark shows the student's phone and address, so both are needed to watch.
  const missing = student && !(student.phone?.trim() && student.address?.trim());
  const [state, setState] = useState({ status: course.hasVideo ? 'loading' : 'none' });
  const [retry, setRetry] = useState(0); // goes up when a remembered link stops working
  const [single, setSingle] = useState(false); // this browser cannot play a playlist
  // The element stays here after the pop-up closes, so the last position can still be saved.
  const player = useRef(null);
  const keepPlayer = (el) => { if (el) player.current = el; };
  const lastSave = useRef(Date.now());
  const counted = useRef(false);
  const retried = useRef(false);

  // The first time a student opens a video, Cloudinary makes their own copy with their details
  // burned in. Long videos take a while, so it asks again until it is ready.
  // The link to that copy never expires, so this browser remembers it: the next time the video
  // starts at once. It is remembered with the details burned into it, so new details (a new
  // phone number, say) get a new copy. If a remembered link stops working, a new one is asked for.
  const who = user ? [user.name, user.phone, user.email, user.address].map((v) => String(v ?? '').trim()).join('|') : '';
  const remembered = user ? `ep-video:${user.id}:${course.id}:${course.videoAt ?? 0}${single ? ':single' : ''}` : '';
  useEffect(() => {
    // Without a phone and address there is nothing to burn in, so the copy is not asked for yet.
    if (!course.hasVideo || missing) return undefined;
    if (retry === 0) {
      try {
        const saved = JSON.parse(localStorage.getItem(remembered) ?? 'null');
        if (saved?.who === who && (saved.url || saved.playlist)) {
          setState({ status: 'ready', url: saved.url, playlist: saved.playlist, saved: true });
          return undefined;
        }
      } catch {
        // nothing remembered
      }
    }
    let live = true;
    let timer;
    let tries = 0;
    const ask = () =>
      getVideo(course.id, { single })
        .then((video) => {
          if (!live) return;
          if (!video) setState({ status: 'none' });
          else if (video.ready) {
            setState({ status: 'ready', url: video.url, playlist: video.playlist, expires: video.expires });
            // A link that expires (videos in R2) is asked for again every time.
            if (!video.expires) {
              try {
                localStorage.setItem(remembered, JSON.stringify({ who, url: video.url, playlist: video.playlist }));
              } catch {
                // storage full or blocked: it is asked for again next time
              }
            }
          }
          else if (video.waiting) {
            // The admin's computer makes this student's copy (Admin -> Video copies): look again
            // every minute while the window is open.
            setState({ status: 'waiting' });
            timer = setTimeout(ask, 60000);
          }
          else {
            // Short videos are ready in seconds, so ask often at first, then every 15 seconds.
            tries += 1;
            setState({ status: 'preparing', reason: video.reason });
            timer = setTimeout(ask, tries < 12 ? 5000 : 15000);
          }
        })
        .catch((error) => live && setState({ status: error.status === 403 ? 'locked' : 'failed', reason: `${error.status ?? ''} ${error.message}`.trim() }));
    ask();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [course.id, course.hasVideo, missing, getVideo, retry, remembered, who, single]);

  // A video cut into parts plays as one stream through hls.js (loaded only when needed). While
  // part k plays, the next parts are made, so the student never waits between parts.
  const playlist = state.status === 'ready' ? state.playlist : null;
  useEffect(() => {
    const v = player.current;
    if (!playlist || !v) return undefined;
    let hls;
    let gone = false;
    const source = URL.createObjectURL(new Blob([playlist], { type: 'application/vnd.apple.mpegurl' }));
    import('hls.js/light').then(({ default: Hls }) => {
      if (gone) return;
      if (!Hls.isSupported()) {
        setSingle(true); // older Safari: the one-file copy instead
        return;
      }
      // Cloudinary may still be making a part the first time it is asked for: wait for it.
      const slow = { maxTimeToFirstByteMs: 150000, maxLoadTimeMs: 300000, timeoutRetry: { maxNumRetry: 3, retryDelayMs: 2000, maxRetryDelayMs: 8000 }, errorRetry: { maxNumRetry: 6, retryDelayMs: 3000, maxRetryDelayMs: 15000 } };
      hls = new Hls({ maxBufferLength: 120, maxMaxBufferLength: 240, fragLoadPolicy: { default: slow } });
      const asked = new Set();
      hls.on(Hls.Events.FRAG_CHANGED, (_, data) => {
        if (asked.has(data.frag.sn)) return;
        asked.add(data.frag.sn);
        makeAhead(course.id, data.frag.sn);
      });
      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) onError();
      });
      hls.loadSource(source);
      hls.attachMedia(v);
    });
    return () => {
      gone = true;
      hls?.destroy();
      URL.revokeObjectURL(source);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playlist, course.id, makeAhead]);

  // A remembered link that no longer plays (video replaced, access changed): forget it, ask again.
  const onError = () => {
    // A link to a video in R2 that stopped working (it expired after hours, say): ask again, once.
    if (state.expires && !retried.current) {
      retried.current = true;
      setState({ status: 'loading' });
      setRetry((n) => n + 1);
      return;
    }
    if (!state.saved) {
      if (playlist || state.expires) setState({ status: 'failed' });
      return;
    }
    localStorage.removeItem(remembered);
    setState({ status: 'loading' });
    setRetry((n) => n + 1);
  };

  // Saves at most every 15 seconds while playing, and always on pause, end and close.
  const report = (force) => {
    const v = player.current;
    if (!student || !v?.duration || !v.currentTime) return;
    if (!force && Date.now() - lastSave.current < 15000) return;
    lastSave.current = Date.now();
    const percent = v.currentTime >= v.duration - 3 ? 100 : Math.floor((v.currentTime / v.duration) * 100);
    saveProgress(course, percent, v.currentTime);
  };
  const reportRef = useRef(report);
  reportRef.current = report;
  useEffect(() => () => reportRef.current(true), []);

  const onLoaded = (e) => {
    const v = e.currentTarget;
    if (course.position > 5 && course.position < v.duration - 5) v.currentTime = course.position;
  };
  const onPlay = () => {
    if (counted.current || !student) return;
    counted.current = true;
    countView();
  };

  const poster = courseImage(course);
  return (
    <div className="vm">
      {course.hasVideo && missing ? (
        <div className="vm__none" style={{ backgroundImage: `url(${poster})` }}>
          <span>
            {t('Add your phone number and address to your profile to watch this video.')}
            <button type="button" className="btn vm__need" onClick={() => openDrawer(<ProfileDrawer />)}>{t('Edit profile')}</button>
          </span>
        </div>
      ) : state.status === 'ready' ? (
        <div className="vm__stage" onContextMenu={(e) => e.preventDefault()}>
        <video
          ref={keepPlayer}
          src={state.playlist ? undefined : state.url}
          poster={poster}
          controls
          autoPlay
          playsInline
          controlsList="nodownload noremoteplayback"
          disablePictureInPicture
          disableRemotePlayback
          onContextMenu={(e) => e.preventDefault()}
          onLoadedMetadata={onLoaded}
          onPlay={onPlay}
          onTimeUpdate={() => report(false)}
          onPause={() => report(true)}
          onEnded={() => report(true)}
          onError={onError}
        />
        </div>
      ) : (
        <div className="vm__none" style={{ backgroundImage: `url(${poster})` }}>
          <span>
            {t({
              loading: 'Loading video...',
              preparing: 'Preparing your copy of the video. The first time can take a few minutes. Keep this window open.',
              waiting: 'Your own copy of this video is being prepared. Please check back a little later.',
              none: 'No video uploaded yet.',
              locked: 'You do not have access to this video.',
              failed: 'The video could not be loaded. Please try again later.',
            }[state.status])}
            {/* Admins see why, e.g. "503 Video protection is not set up yet" */}
            {isAdmin && state.reason && <small className="vm__why">{state.reason}</small>}
          </span>
        </div>
      )}
      <h2>{t(course.title)}</h2>
      <p>{t(course.category)}{course.duration && ` · ${course.duration}`}</p>
    </div>
  );
}
