import { useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { CourseModal, LoginModal } from '../components/modals.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useLang } from '../i18n/LangContext.jsx';

const empty = { name: '', email: '', phone: '', address: '', password: '', confirm: '' };

// Create account page for students. New accounts start with no course access.
export default function Register() {
  const { register, openModal, courses, user } = useApp();
  const navigate = useNavigate();
  // Set when the visitor pressed "View course" before having an account.
  const course = courses.find((c) => c.id === useLocation().state?.courseId);
  const { t, lang } = useLang();
  const [form, setForm] = useState(empty);
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const confirmInput = useRef(null);

  const field = (name) => ({
    name,
    required: true,
    value: form[name],
    onChange: (e) => { setForm({ ...form, [name]: e.target.value }); setError(''); },
  });

  const onSubmit = async (event) => {
    event.preventDefault();
    if (form.password !== form.confirm) {
      setError('The two passwords do not match.');
      confirmInput.current.focus();
      return;
    }
    setBusy(true);
    const problem = await register({ name: form.name.trim(), email: form.email.trim(), password: form.password, phone: form.phone.trim(), address: form.address.trim() });
    setBusy(false);
    if (problem) {
      setError(problem);
      return;
    }
    if (course) {
      // Back to the course they wanted, so they can ask for access.
      navigate('/courses');
      openModal(<CourseModal course={course} />);
    } else {
      navigate('/dashboard');
    }
  };

  // Already signed in (and not just signed up on this page): go to the dashboard.
  if (user && !busy && !course) return <Navigate to="/dashboard" replace />;

  return (
    <main className="s-main">
      <section className="k-hero">
        <div className="s-wrap k-hero__grid">
          <aside className="k-panel">
            <img src="/img/photo-signup.webp" alt="" />
            <div className="k-panel__body">
              <span className="s-eyebrow s-eyebrow--dark">{t('Join for free')}</span>
              <h1>{lang === 'si' ? <>අදම <em>ඉගෙනීම</em> අරඹන්න</> : <>Start <em>learning</em> today</>}</h1>
              <p>{t('Create your student account to enrol in courses and track your progress.')}</p>
              <ul className="k-list">
                <li><Icon name="playCircle" /><span><b>{t('Short video lessons')}</b>{t('Learn at your own pace, on any device')}</span></li>
                <li><Icon name="chart" /><span><b>{t('Track your progress')}</b>{t('See what you finished and what comes next')}</span></li>
                <li><Icon name="certificate" /><span><b>{t('Earn certificates')}</b>{t('Get a certificate for every course you complete')}</span></li>
              </ul>
            </div>
          </aside>

          <form className="s-form" onSubmit={onSubmit}>
            <h2>{t('Create your account')}</h2>
            <p>{t('It only takes a minute. All fields are required.')}</p>
            {course && <div className="r-course" role="status">{t('Create an account to view “{title}”.', { title: t(course.title) })}</div>}
            <label className="s-input">
              <span>{t('Full name')}</span>
              <input {...field('name')} placeholder={t('e.g. Kasun Perera')} autoComplete="name" autoFocus />
            </label>
            <div className="s-form__row">
              <label className="s-input">
                <span>{t('Email address')}</span>
                <input type="email" {...field('email')} placeholder="you@example.com" autoComplete="email" />
              </label>
              <label className="s-input">
                <span>{t('Phone number')}</span>
                <input type="tel" {...field('phone')} pattern="[+0-9 ]{9,15}" placeholder="07X XXX XXXX" autoComplete="tel" title={t('Use numbers only, e.g. 0771234567')} />
              </label>
            </div>
            <label className="s-input">
              <span>{t('Address')}</span>
              <textarea {...field('address')} rows={2} placeholder={t('House no., street, town')} autoComplete="street-address" aria-describedby="address-why" />
              <small className="r-hint" id="address-why">{t('We post tutes and study materials to your home, so please give your full address.')}</small>
            </label>
            <div className="s-form__row">
              <label className="s-input r-pass">
                <span>{t('Password')}</span>
                <input type={show ? 'text' : 'password'} {...field('password')} minLength={8} placeholder={t('At least 8 characters')} autoComplete="new-password" />
                <button type="button" className="r-eye" onClick={() => setShow(!show)} aria-pressed={show}>{t(show ? 'Hide' : 'Show')}</button>
              </label>
              <label className="s-input">
                <span>{t('Confirm password')}</span>
                <input ref={confirmInput} type={show ? 'text' : 'password'} {...field('confirm')} placeholder={t('Type it again')} autoComplete="new-password" aria-invalid={!!error} />
              </label>
            </div>
            <label className="r-terms">
              <input type="checkbox" required />
              <span>{t('I agree to the terms of use and privacy policy')}</span>
            </label>
            {error && <div className="r-error" role="alert">{t(error)}</div>}
            <button className="s-btn s-btn--primary s-btn--block" disabled={busy}>{t(busy ? 'Creating your account...' : 'Create account')} <Icon name="arrow" /></button>
            <p className="r-alt">{t('Already have an account?')} <button type="button" className="s-link" onClick={() => openModal(<LoginModal />)}>{t('Log in')}</button></p>
          </form>
        </div>
      </section>
    </main>
  );
}
