import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { LoginModal } from '../components/modals.jsx';
import { useApp } from '../context/AppContext.jsx';

const empty = { name: '', email: '', password: '', confirm: '' };

// Create account page for students. register() in AppContext is where a real sign-up API call goes.
export default function Register() {
  const { register, openModal } = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState(empty);
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const confirmInput = useRef(null);

  const field = (name) => ({
    name,
    required: true,
    value: form[name],
    onChange: (e) => { setForm({ ...form, [name]: e.target.value }); setError(''); },
  });

  const onSubmit = (event) => {
    event.preventDefault();
    if (form.password !== form.confirm) {
      setError('The two passwords do not match.');
      confirmInput.current.focus();
      return;
    }
    register({ name: form.name.trim(), email: form.email.trim() });
    navigate('/dashboard');
  };

  return (
    <main className="s-main">
      <section className="k-hero">
        <div className="s-wrap k-hero__grid">
          <aside className="k-panel">
            <img src="/img/photo-signup.webp" alt="" />
            <div className="k-panel__body">
              <span className="s-eyebrow s-eyebrow--dark">Join for free</span>
              <h1>Start <em>learning</em> today</h1>
              <p>Create your student account to enrol in courses and track your progress.</p>
              <ul className="k-list">
                <li><Icon name="playCircle" /><span><b>Short video lessons</b>Learn at your own pace, on any device</span></li>
                <li><Icon name="chart" /><span><b>Track your progress</b>See what you finished and what comes next</span></li>
                <li><Icon name="certificate" /><span><b>Earn certificates</b>Get a certificate for every course you complete</span></li>
              </ul>
            </div>
          </aside>

          <form className="s-form" onSubmit={onSubmit}>
            <h2>Create your account</h2>
            <p>It only takes a minute. All fields are required.</p>
            <label className="s-input">
              <span>Full name</span>
              <input {...field('name')} placeholder="e.g. Kasun Perera" autoComplete="name" autoFocus />
            </label>
            <label className="s-input">
              <span>Email address</span>
              <input type="email" {...field('email')} placeholder="you@example.com" autoComplete="email" />
            </label>
            <div className="s-form__row">
              <label className="s-input r-pass">
                <span>Password</span>
                <input type={show ? 'text' : 'password'} {...field('password')} minLength={8} placeholder="At least 8 characters" autoComplete="new-password" />
                <button type="button" className="r-eye" onClick={() => setShow(!show)} aria-pressed={show}>{show ? 'Hide' : 'Show'}</button>
              </label>
              <label className="s-input">
                <span>Confirm password</span>
                <input ref={confirmInput} type={show ? 'text' : 'password'} {...field('confirm')} placeholder="Type it again" autoComplete="new-password" aria-invalid={!!error} />
              </label>
            </div>
            <label className="r-terms">
              <input type="checkbox" required />
              <span>I agree to the terms of use and privacy policy</span>
            </label>
            {error && <div className="r-error" role="alert">{error}</div>}
            <button className="s-btn s-btn--primary s-btn--block">Create account <Icon name="arrow" /></button>
            <p className="r-alt">Already have an account? <button type="button" className="s-link" onClick={() => openModal(<LoginModal />)}>Log in</button></p>
            <p className="r-note">This preview keeps your account only until the page is reloaded.</p>
          </form>
        </div>
      </section>
    </main>
  );
}
