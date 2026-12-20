import { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { courseImage } from '../data/courses.js';
import { useLang } from '../i18n/LangContext.jsx';
import { Avatar } from './dashboardParts.jsx';

// A checkbox that can also show "some selected" (a dash), used for "All courses" and each category.
function GroupCheck({ ids, value, onChange, children }) {
  const ref = useRef(null);
  const picked = ids.filter((id) => value.includes(id)).length;
  const all = ids.length > 0 && picked === ids.length;
  useEffect(() => {
    ref.current.indeterminate = picked > 0 && !all;
  }, [picked, all]);
  const toggle = () => onChange(all ? value.filter((id) => !ids.includes(id)) : [...new Set([...value, ...ids])]);
  return (
    <label className="ap__group">
      <input ref={ref} type="checkbox" checked={all} onChange={toggle} />
      {children}
    </label>
  );
}

// Pick which courses a student can open: everything, whole categories, or single courses.
// value is an array of course ids.
export function AccessPicker({ value, onChange }) {
  const { courses } = useApp();
  const { t } = useLang();
  const categories = [...new Set(courses.map((c) => c.category))];
  const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);

  return (
    <div className="ap">
      <GroupCheck ids={courses.map((c) => c.id)} value={value} onChange={onChange}>
        <span className="ap__all"><b>{t('All courses')}</b><small>{t('{n} of {total} selected', { n: value.length, total: courses.length })}</small></span>
      </GroupCheck>

      {categories.map((cat) => {
        const list = courses.filter((c) => c.category === cat);
        const picked = list.filter((c) => value.includes(c.id)).length;
        return (
          <fieldset className="ap__cat" key={cat}>
            <legend className="vh">{t(cat)}</legend>
            <GroupCheck ids={list.map((c) => c.id)} value={value} onChange={onChange}>
              <span className="ap__catname">{t(cat)}</span>
              <small>{picked} / {list.length}</small>
            </GroupCheck>
            {list.map((c) => (
              <label className="ap__course" key={c.id}>
                <input type="checkbox" checked={value.includes(c.id)} onChange={() => toggle(c.id)} />
                <img src={courseImage(c)} alt="" />
                <span><b>{t(c.title)}</b><small>{t(c.category)}{c.duration && ` · ${c.duration}`}</small></span>
              </label>
            ))}
          </fieldset>
        );
      })}
    </div>
  );
}

// Side panel: change which courses one student can open.
export function AccessDrawer({ studentId }) {
  const { students, courses, setAccess, closeModal } = useApp();
  const { t } = useLang();
  const student = students.find((s) => s.id === studentId);
  // Ids of deleted courses are dropped when the list is saved.
  const [ids, setIds] = useState(student.access.filter((id) => courses.some((c) => c.id === id)));
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    if (await setAccess(studentId, ids)) closeModal();
    else setBusy(false);
  };

  return (
    <form className="dw" onSubmit={onSubmit}>
      <header className="dw__head">
        <h2>{t('Course access')}</h2>
        <p>{t('Choose the courses this student can watch.')}</p>
      </header>
      <div className="dw__body">
        <div className="ap__who">
          <Avatar name={student.name} photo={student.photo} />
          <span><b>{student.name}</b><small>{student.email}</small></span>
        </div>
        <AccessPicker value={ids} onChange={setIds} />
      </div>
      <footer className="dw__foot">
        <div>
          <button type="button" className="btn alt" onClick={closeModal} disabled={busy}>{t('Cancel')}</button>
          <button className="btn" disabled={busy}>{t(busy ? 'Saving...' : 'Save access ({n})', { n: ids.length })}</button>
        </div>
      </footer>
    </form>
  );
}

// Side panel: add a student account and, if wanted, give course access at the same time.
export function AddStudentDrawer() {
  const { addStudent, closeModal } = useApp();
  const { t } = useLang();
  const [ids, setIds] = useState([]);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    const ok = await addStudent({ name: form.get('name').trim(), email: form.get('email').trim(), phone: form.get('phone').trim(), address: form.get('address').trim(), access: ids });
    if (ok) closeModal();
    else setBusy(false);
  };

  return (
    <form className="dw" onSubmit={onSubmit}>
      <header className="dw__head">
        <h2>{t('Add Student')}</h2>
        <p>{t('Create the account, then choose the courses they can watch.')}</p>
      </header>
      <div className="dw__body">
        <section className="dw__step">
          <h3><i>1</i>{t('Student details')}</h3>
          <label>{t('Full name')}<input name="name" required autoComplete="off" /></label>
          <label>{t('Email address')}<input name="email" type="email" required autoComplete="off" /></label>
          <label>{t('Phone number')}<input name="phone" type="tel" required pattern="[+0-9 ]{9,15}" placeholder="07X XXX XXXX" autoComplete="off" /></label>
          <label>{t('Address')}<textarea name="address" required rows={2} maxLength={300} placeholder={t('House no., street, town')} autoComplete="off" /></label>
          <p className="dw__note">{t('The student gets an email with a link to choose their password.')}</p>
        </section>
        <section className="dw__step">
          <h3><i>2</i>{t('Course access')}</h3>
          <AccessPicker value={ids} onChange={setIds} />
        </section>
      </div>
      <footer className="dw__foot">
        <div>
          <button type="button" className="btn alt" onClick={closeModal} disabled={busy}>{t('Cancel')}</button>
          <button className="btn" disabled={busy}>{t(busy ? 'Saving...' : 'Add student')}</button>
        </div>
      </footer>
    </form>
  );
}
