import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Avatar, matches, Panel, Row } from '../../components/dashboardParts.jsx';
import Icon from '../../components/Icon.jsx';
import { AccessDrawer, AddStudentDrawer } from '../../components/access.jsx';
import { ConfirmModal, CourseDrawer, useFile, VideoModal } from '../../components/modals.jsx';
import { PayStatus, SlipModal, SlipThumb } from '../../components/payments.jsx';
import { categoryImage, courseImage, starterCategories } from '../../data/courses.js';
import { checkFile, MAX_IMAGE_MB } from '../../lib/cloudinary.js';
import { dateOf } from '../../lib/api.js';
import { startCopies, stopCopies, useCopies } from '../../lib/copies.js';
import { useApp } from '../../context/AppContext.jsx';
import { useLang } from '../../i18n/LangContext.jsx';
import AnalyticsChart from './AnalyticsChart.jsx';
import StatCards from './StatCards.jsx';

export function AdminCourses() {
  const { query } = useOutletContext();
  const { courses, coursesReady, openModal, openDrawer, deleteCourse } = useApp();
  const { t } = useLang();
  const shown = courses.filter((c) => matches(query, c.title, c.category, t(c.title), t(c.category)));
  const askDelete = (c) =>
    openModal(
      <ConfirmModal
        title={t('Delete "{title}"?', { title: t(c.title) })}
        text={t('Students lose this course. Its video, every student\'s copy and the picture are deleted for good.')}
        action={t('Delete course')}
        onConfirm={() => deleteCourse(c)}
      />,
    );
  return (
    <Panel
      title={t('Courses')}
      empty={courses.length > 0 && !shown.length}
      action={<button className="btn" onClick={() => openDrawer(<CourseDrawer />)}><Icon name="plus" />{t('Add Course')}</button>}
    >
      {coursesReady && courses.length === 0 && (
        <div className="mc-lock">
          <span><Icon name="book" /></span>
          <div>
            <b>{t('No courses yet')}</b>
            <p>{t('Add your first course with Add Course.')}</p>
          </div>
        </div>
      )}
      {/* Video cards: thumbnail with the video length, then the title and details */}
      <div className="yt-grid">
        {shown.map((c) => (
          <article className="yt" key={c.id}>
            <button className="yt__thumb" onClick={() => openModal(<VideoModal course={c} />)} aria-label={t('Play {title}', { title: t(c.title) })}>
              <img src={courseImage(c)} alt="" loading="lazy" />
              <span className="yt__play"><Icon name="play" /></span>
              {c.duration && <span className="yt__dur">{c.duration}</span>}
              {!c.hasVideo && <span className="yt__new yt__new--warn">{t('No video')}</span>}
            </button>
            <div className="yt__body">
              <img className="yt__logo" src="/img/logo.webp" alt="" />
              <div>
                <h3>{t(c.title)}</h3>
                <p>{t(c.category)}</p>
                <p>{c.enrolled > 0 ? t('{n} students', { n: c.enrolled }) : t('No students yet')}</p>
              </div>
            </div>
            <div className="yt__acts">
              <button className="btn alt" onClick={() => openDrawer(<CourseDrawer course={c} />)}>{t('Edit')}</button>
              <button className="btn alt yt__del" onClick={() => askDelete(c)} aria-label={t('Delete "{title}"?', { title: t(c.title) })}>{t('Delete')}</button>
            </div>
          </article>
        ))}
      </div>
    </Panel>
  );
}

// Course requests: the student's name, address, email and NIC for one course.
function CourseRequests() {
  const { requests, studentById, courseById, reviewRequest } = useApp();
  const { t } = useLang();
  if (!requests.length) return null;
  const waiting = requests.filter((r) => r.status === 'pending').length;
  return (
    <Panel title={<>{t('Course requests')}{waiting > 0 && <span className="pay-count">{waiting}</span>}</>}>
      <div className="slp">
        {requests.map((r) => {
          const who = studentById(r.studentId);
          const title = courseById(r.courseId)?.title ?? r.courseTitle;
          return (
            <div className="slp__row rq__row" key={r.id}>
              <Avatar name={r.name} photo={who?.photo} />
              <span className="slp__who"><b>{r.name}</b><small>{t(title)}</small><small>{dateOf(r.createdAt)}</small></span>
              <dl className="rq__info">
                <div><dt>{t('Email')}</dt><dd>{r.email}</dd></div>
                <div><dt>{t('NIC')}</dt><dd>{r.nic}</dd></div>
                {who?.phone && <div><dt>{t('Phone')}</dt><dd>{who.phone}</dd></div>}
                <div className="rq__addr"><dt>{t('Address')}</dt><dd>{r.address}</dd></div>
              </dl>
              {r.status === 'pending' ? (
                <span className="slp__acts">
                  <button className="btn alt" onClick={() => reviewRequest(r.id, false)}>{t('Decline')}</button>
                  <button className="btn" onClick={() => reviewRequest(r.id, true)}><Icon name="check" />{t('Give access')}</button>
                </span>
              ) : (
                <span className={`pst pst--${r.status === 'approved' ? 'approved' : 'rejected'}`}>{t(r.status === 'approved' ? 'Access given' : 'Declined')}</span>
              )}
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

// Payment slips sent by students. Approving one opens that course for the student.
function PaymentSlips() {
  const { payments, courseById, openModal, reviewPayment } = useApp();
  const { t } = useLang();
  if (!payments.length) return null;
  const waiting = payments.filter((p) => p.status === 'pending').length;
  return (
    <Panel title={<>{t('Payment slips')}{waiting > 0 && <span className="pay-count">{waiting}</span>}</>}>
      <div className="slp">
        {payments.map((p) => {
          const title = courseById(p.courseId)?.title ?? p.courseTitle;
          return (
            <div className="slp__row" key={p.id}>
              <button className="slip-th slip-th--btn" onClick={() => openModal(<SlipModal slip={p.slip} />)} aria-label={t('View slip')}>
                <SlipThumb slip={p.slip} />
              </button>
              <span className="slp__who"><b>{p.studentName}</b><small>{t(title)}</small></span>
              <span className="slp__meta">{[dateOf(p.createdAt), p.amount && `Rs. ${p.amount}`, p.reference].filter(Boolean).join(' · ')}</span>
              {p.status === 'pending' ? (
                <span className="slp__acts">
                  <button className="btn alt" onClick={() => reviewPayment(p.id, false)}>{t('Reject')}</button>
                  <button className="btn" onClick={() => reviewPayment(p.id, true)}><Icon name="check" />{t('Approve')}</button>
                </span>
              ) : (
                <PayStatus status={p.status} />
              )}
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

// Every student with the courses they can open. "Manage access" opens the side panel.
export function Students() {
  const { query } = useOutletContext();
  const { students, courses, openDrawer } = useApp();
  const { t } = useLang();
  const shown = [...students].sort((a, b) => a.name.localeCompare(b.name)).filter((s) => matches(query, s.name, s.email, s.phone ?? ''));
  const accessText = (n) => (n === 0 ? t('No access yet') : n === courses.length ? t('All courses') : n === 1 ? t('1 course') : t('{n} courses', { n }));
  return (
    <>
    <CourseRequests />
    <PaymentSlips />
    <Panel
      title={t('Students')}
      empty={!shown.length}
      action={<button className="btn" onClick={() => openDrawer(<AddStudentDrawer />)}><Icon name="plus" />{t('Add Student')}</button>}
    >
      <div className="stl">
        {shown.map((s) => {
          const open = courses.filter((c) => s.access.includes(c.id));
          return (
            <div className="stl__row" key={s.id}>
              <Avatar name={s.name} photo={s.photo} />
              <span className="stl__who"><b>{s.name}</b><small>{[s.email, s.phone].filter(Boolean).join(' · ')}</small></span>
              <span className="stl__courses">
                {open.slice(0, 2).map((c) => <em key={c.id}>{t(c.title)}</em>)}
                {open.length > 2 && <em className="more">+{open.length - 2}</em>}
              </span>
              <span className={`stl__count${open.length ? '' : ' is-none'}`}><Icon name={open.length ? 'check' : 'lock'} />{accessText(open.length)}</span>
              <button className="btn alt stl__btn" onClick={() => openDrawer(<AccessDrawer studentId={s.id} />)}>{t('Manage access')}</button>
            </div>
          );
        })}
      </div>
    </Panel>
    </>
  );
}

export function Analytics() {
  return (
    <>
      <div className="rw" style={{ gridTemplateColumns: '1fr' }}><AnalyticsChart /></div>
      <StatCards style={{ marginTop: 'calc(16 * var(--v))' }} />
    </>
  );
}

export function Messages() {
  const { query } = useOutletContext();
  const { inbox } = useApp();
  const { t } = useLang();
  const shown = inbox.filter((m) => matches(query, m.name, m.text, t(m.text), m.email ?? ''));
  return (
    <Panel title={t('Messages')} empty={inbox.length > 0 && !shown.length}>
      {inbox.length === 0 && <p className="pay-empty">{t('No messages yet. Messages from the Contact page show up here.')}</p>}
      {shown.map((m) => (
        <Row
          key={m.id}
          icon="chat"
          title={m.email ? <>{m.name} · <a className="lk" href={`mailto:${m.email}`}>{m.email}</a></> : m.name}
          text={t(m.text)}
          value={m.time}
        />
      ))}
    </Panel>
  );
}

// Course categories: the list the Add Course panel, the Courses page filter and the footer use.
export function Categories() {
  const { categories, courses, addCategory, addCategories, updateCategory, renameCategory, setCategoryImage, deleteCategory, openModal, showToast } = useApp();
  const { t } = useLang();
  const [busy, setBusy] = useState(false);
  const [percent, setPercent] = useState(null);
  const [picture, pickPicture, pictureError, clearPicture] = useFile('image');
  const [changing, setChanging] = useState(null); // id of the row whose picture is uploading
  const [editing, setEditing] = useState(null); // id of the row whose name is being changed
  const used = (name) => courses.filter((c) => c.category === name).length;

  const addStarters = async () => {
    setBusy(true);
    await addCategories(starterCategories);
    setBusy(false);
  };
  const onAdd = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get('name')).trim();
    const nameSi = String(data.get('nameSi')).trim();
    if (!name) return;
    if (categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      showToast(t('"{name}" is already a category.', { name }));
      return;
    }
    if (!picture) {
      showToast(t('Choose a picture for the category.'));
      return;
    }
    setBusy(true);
    setPercent(0);
    const ok = await addCategory({ name, nameSi, imageFile: picture.raw, onProgress: setPercent });
    setBusy(false);
    setPercent(null);
    if (ok) {
      form.reset();
      clearPicture();
    }
  };
  const changePicture = async (c, file) => {
    if (!file) return;
    const problem = checkFile(file, 'image');
    if (problem) {
      showToast(t(problem, { n: MAX_IMAGE_MB }));
      return;
    }
    setChanging(c.id);
    await setCategoryImage(c.id, file);
    setChanging(null);
  };
  const saveName = async (event, c) => {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get('name')).trim();
    if (!name || name === c.name) return setEditing(null);
    if (categories.some((x) => x.id !== c.id && x.name.toLowerCase() === name.toLowerCase())) {
      showToast(t('"{name}" is already a category.', { name }));
      return;
    }
    setBusy(true);
    const ok = await renameCategory(c.id, name, courses.filter((x) => x.category === c.name).map((x) => x.id));
    setBusy(false);
    if (ok !== false) setEditing(null);
  };
  const saveSi = (c, value) => {
    const nameSi = value.trim();
    if (nameSi !== (c.nameSi ?? '')) updateCategory(c.id, { nameSi });
  };
  const askDelete = (c) =>
    openModal(
      <ConfirmModal
        title={t('Delete "{title}"?', { title: t(c.name) })}
        text={t('It is removed from the list. No course uses it.')}
        action={t('Delete category')}
        onConfirm={() => deleteCategory(c.id)}
      />,
    );

  return (
    <Panel title={t('Categories')}>
      <p className="cat-intro">{t('The Courses page shows one card per category. Visitors open a category to see its courses. Pick one when you add a course.')}</p>
      <form className="cat-add" onSubmit={onAdd}>
        <fieldset disabled={busy}>
          <label className={`cat-pic${picture ? ' has-pic' : ''}`}>
            {picture ? <img src={picture.url} alt="" /> : <><Icon name="image" /><span>{t('Choose a picture')}</span></>}
            <input type="file" accept="image/*" onChange={(e) => pickPicture(e.target.files[0])} aria-label={t('Category picture')} />
          </label>
          <div className="cat-add__fields">
            <label>{t('Category name')}<input name="name" required maxLength={60} placeholder={t('e.g. Trading')} /></label>
            <label>{t('Sinhala name (optional)')}<input name="nameSi" lang="si" maxLength={60} placeholder="උදා: ට්‍රේඩිං" /></label>
            <button className="btn"><Icon name="plus" />{t(busy ? 'Saving...' : 'Add category')}</button>
          </div>
        </fieldset>
        <small className="cat-add__hint">{t('Picture: JPG or PNG, 16:9 looks best')} · {t('up to {n} MB', { n: MAX_IMAGE_MB })}</small>
        {pictureError && <p className="up__err" role="alert">{t(pictureError, { n: MAX_IMAGE_MB })}</p>}
        {percent !== null && (
          <div className="upl" role="progressbar" aria-label={t('Uploading picture')} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
            <span>{t('Uploading picture')}</span><b>{percent}%</b>
            <i><i style={{ width: `${percent}%` }} /></i>
          </div>
        )}
      </form>

      {categories.length === 0 ? (
        <div className="mc-lock">
          <span><Icon name="tag" /></span>
          <div>
            <b>{t('No categories yet')}</b>
            <p>{t('Add your own above, or start with Trading and Fiverr.')}</p>
            <div className="mc-lock__acts">
              <button className="btn" disabled={busy} onClick={addStarters}>{t('Add Trading and Fiverr')}</button>
            </div>
          </div>
        </div>
      ) : (
        <ul className="cat-list">
          {categories.map((c) => {
            const n = used(c.name);
            return (
              <li key={c.id}>
                <label className={`cat-list__pic${changing === c.id ? ' is-busy' : ''}`}>
                  <img src={categoryImage(c, courses.filter((x) => x.category === c.name))} alt="" />
                  <span>{t(changing === c.id ? 'Uploading...' : c.image ? 'Change' : 'Add picture')}</span>
                  <input type="file" accept="image/*" disabled={changing !== null} onChange={(e) => changePicture(c, e.target.files[0])} aria-label={t('Picture for {name}', { name: c.name })} />
                </label>
                <span className="cat-list__name">
                  {editing === c.id ? (
                    <form className="cat-list__edit" onSubmit={(e) => saveName(e, c)}>
                      <input name="name" required maxLength={60} defaultValue={c.name} autoFocus aria-label={t('Category name')} onKeyDown={(e) => e.key === 'Escape' && setEditing(null)} />
                      <button className="btn" disabled={busy}>{t(busy ? 'Saving...' : 'Save changes')}</button>
                      <button type="button" className="btn alt cat-list__cancel" disabled={busy} onClick={() => setEditing(null)}>{t('Cancel')}</button>
                    </form>
                  ) : (
                    <b>{c.name}</b>
                  )}
                  <small>{n === 0 ? t('No courses yet') : n === 1 ? t('1 course') : t('{n} courses', { n })}</small>
                  {!c.image && <small className="cat-list__warn">{t('No picture yet')}</small>}
                </span>
                <label className="cat-list__si">
                  <span className="vh">{t('Sinhala name for {name}', { name: c.name })}</span>
                  <input lang="si" maxLength={60} defaultValue={c.nameSi} placeholder={t('Sinhala name (optional)')} onBlur={(e) => saveSi(c, e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
                </label>
                <button className="btn alt cat-list__editbtn" disabled={editing !== null} onClick={() => setEditing(c.id)}>
                  <Icon name="edit" />{t('Edit')}
                </button>
                <button
                  className="btn alt yt__del"
                  disabled={n > 0}
                  title={n > 0 ? t('Move or delete its courses first.') : undefined}
                  onClick={() => askDelete(c)}
                >
                  {t('Delete')}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

// Students' own copies of the videos (in R2), with their details burned in. They are made in
// this browser, one at a time, while the admin panel is open (lib/copies.js).
export function VideoCopies() {
  const { t } = useLang();
  const { copyJobs, videoCopies, courseVideos } = useApp();
  const copies = useCopies();
  const running = !!copies.current;
  const failed = copyJobs.filter((j) => copies.failed[j.id]);
  const waiting = copyJobs.filter((j) => !copies.failed[j.id] && j.id !== copies.current?.id);
  const used = videoCopies.reduce((sum, c) => sum + (Number(c.size) || 0), 0) + courseVideos.reduce((sum, v) => sum + (Number(v.size) || 0), 0);
  const gb = (bytes) => (bytes / 1024 ** 3).toFixed(bytes < 1024 ** 3 ? 2 : 1);
  const action = running || (copies.auto && waiting.length)
    ? <button className="btn alt" onClick={stopCopies}>{t('Pause')}</button>
    : <button className="btn" disabled={!copyJobs.length} onClick={startCopies}>{t(failed.length ? 'Try again' : 'Make copies')}</button>;
  const line = (j, note) => (
    <li key={j.id}>
      <span className="ic"><Icon name="user" /></span>
      <span><b>{j.studentName}</b><small>{t(j.courseTitle)}</small></span>
      <small className={note.bad ? 'vcp__bad' : undefined}>{note.text}</small>
    </li>
  );
  return (
    <Panel title={t('Video copies')} action={action}>
      <p className="vcp__intro">
        {t('Each student gets their own copy of a video, with their name, phone, email and address burned into the picture. Copies are made on this computer while the admin panel is open, one at a time. Keep this tab open until they are done.')}
      </p>
      {running && (
        <div className="upl" role="progressbar" aria-label={t('Making a copy')} aria-valuenow={copies.current.percent} aria-valuemin={0} aria-valuemax={100}>
          <span>{t('{name}: {course}', { name: copies.current.studentName, course: t(copies.current.courseTitle) })}</span><b>{copies.current.percent}%</b>
          <i><i style={{ width: `${copies.current.percent}%` }} /></i>
        </div>
      )}
      <div className="vcp__stats">
        <span><b>{copyJobs.length}</b><small>{t('To make')}</small></span>
        <span><b>{videoCopies.length}</b><small>{t('Made')}</small></span>
        <span><b>{gb(used)} GB</b><small>{t('Storage used (10 GB free)')}</small></span>
      </div>
      {!copyJobs.length ? (
        <div className="mc-lock">
          <span><Icon name="check" /></span>
          <div>
            <b>{t('Every student has their copies.')}</b>
            <p>{t('When a student gets a course, their copy shows up here and is made by itself.')}</p>
          </div>
        </div>
      ) : (
        <ul className="vcp__list">
          {failed.map((j) => line(j, { bad: true, text: `${t('Failed')}: ${copies.failed[j.id]}` }))}
          {waiting.slice(0, 100).map((j) => line(j, { text: t(j.remake ? 'New details: made again' : copies.auto ? 'Waiting' : 'Paused') }))}
          {waiting.length > 100 && <li><small>{t('and {n} more', { n: waiting.length - 100 })}</small></li>}
        </ul>
      )}
    </Panel>
  );
}

export function Settings() {
  const { t } = useLang();
  const { courses, protectVideo, diagnoseVideo, showToast } = useApp();
  const [busy, setBusy] = useState(false);
  const [check, setCheck] = useState(null);
  // Asks the Worker to try the first video in several ways and shows the answers.
  const runCheck = async () => {
    const first = courses.find((x) => x.hasVideo);
    if (!first) return showToast(t('No video uploaded yet.'));
    setCheck({ busy: true });
    try {
      setCheck({ title: first.title, report: await diagnoseVideo(first.id) });
    } catch (error) {
      setCheck({ title: first.title, report: { error: `${error.status ?? ''} ${error.message}` } });
    }
  };
  // Older videos were uploaded public. This makes each one private, once.
  const protectAll = async () => {
    setBusy(true);
    let done = 0;
    let failed = 0;
    let reason = '';
    for (const c of courses.filter((x) => x.hasVideo)) {
      try {
        if ((await protectVideo(c.id)).changed) done += 1;
      } catch (error) {
        console.error('protect', c.id, error);
        failed += 1;
        reason ||= error.message; // Cloudinary's own words, e.g. that it is still busy
      }
    }
    setBusy(false);
    showToast(failed ? `${t('{n} videos could not be protected. Check the Worker settings.', { n: failed })} (${reason})` : t('All videos are protected ({n} changed).', { n: done }));
  };
  return (
    <Panel title={t('Settings')}>
      <Row
        icon="lock"
        title={t('Protect videos')}
        text={t('Makes every video private. Students then get their own copy with their name, phone, email and address in the picture, also when downloaded.')}
        value={<button className="btn" disabled={busy} onClick={protectAll}>{t(busy ? 'Protecting...' : 'Protect videos')}</button>}
      />
      <Row
        icon="gear"
        title={t('Check video setup')}
        text={t('Tries the first video in a few ways and shows what Cloudinary answers. Send a screenshot of the result if videos do not play.')}
        value={<button className="btn alt" disabled={check?.busy} onClick={runCheck}>{t(check?.busy ? 'Checking...' : 'Check')}</button>}
      />
      {check?.report && (
        <pre className="vchk">{`${check.title}\n${Object.entries(check.report).map(([k, v]) => `${k}: ${v}`).join('\n')}`}</pre>
      )}
      <Row icon="cap" title={t('Platform name')} text={t('Shown in the header and footer')} value="Everything Practically" />
      <Row icon="mail" title={t('Support email')} text={t('Shown on the Contact page')} value="everythingpractically2024@gmail.com" />
      <Row icon="pin" title={t('Location')} text={t('Shown on the Contact page')} value={t('Colombo, Sri Lanka')} />
    </Panel>
  );
}
