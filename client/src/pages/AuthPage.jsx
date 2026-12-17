import { useState } from 'react';
import { Activity, ArrowRight, ChartNoAxesCombined, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Brand } from '../components/Brand.jsx';
import { useAuth } from '../context/auth.js';

function checkAuth(data, register) {
  const errors = {};
  if (register && !data.name.trim()) errors.name = 'Enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(data.email.trim())) errors.email = 'Enter a valid email address.';
  if (!data.password) errors.password = 'Enter a password.';
  else if ((register && data.password.length < 8) || new TextEncoder().encode(data.password).length > 72) {
    errors.password = 'Use at least 8 characters and at most 72 bytes.';
  }
  return errors;
}

export function AuthPage({ register = false }) {
  const { authenticate } = useAuth();
  const [visible, setVisible] = useState(false);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    const invalid = checkAuth(values, register);
    setErrors(invalid);
    setNotice('');
    if (Object.keys(invalid).length) {
      form.elements.namedItem(Object.keys(invalid)[0])?.focus();
      return;
    }
    setSaving(true);
    try {
      await authenticate(register ? 'register' : 'login', values);
    } catch (error) {
      const fields = error.fields || {};
      setErrors(fields);
      if (!Object.keys(fields).length) setNotice(error.message || 'Unable to sign in. Try again.');
      else form.elements.namedItem(Object.keys(fields)[0])?.focus();
    } finally {
      setSaving(false);
    }
  }

  function fieldError(name) {
    return errors[name] && <span className="field-error" id={`auth-${name}-error`} role="alert">{errors[name]}</span>;
  }

  function fieldState(name) {
    return { 'aria-invalid': !!errors[name], 'aria-describedby': errors[name] ? `auth-${name}-error` : undefined };
  }

  return (
    <div className="grid min-h-svh grid-cols-[minmax(360px,.95fr)_minmax(440px,1.05fr)] max-[820px]:grid-cols-1">
      <aside className="auth-grid flex flex-col justify-between bg-forest p-[clamp(34px,5vw,72px)] text-[#e8f7ee] max-[820px]:hidden">
        <Brand />
        <div className="mt-[74px] mb-[clamp(20px,11vh,120px)] -ml-6 max-w-[505px] rounded-2xl bg-forest p-6">
          <span className="mb-7 grid size-[58px] place-items-center rounded-2xl border border-[#4a7064] bg-[#255346] text-[#b5e5c8]"><Activity size={30} aria-hidden="true" /></span>
          <h2 className="text-[clamp(2.6rem,5vw,5.3rem)] font-[730] leading-[1.02] tracking-[-.07em]">A clearer picture of your glucose.</h2>
          <p className="mt-5 max-w-[34ch] text-[1.08rem] text-[#c4dbd0]">Record readings throughout your day and compare them over time.</p>
          <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-3.5 text-[.83rem] text-[#dcefe4] [&>li]:flex [&>li]:items-center [&>li]:gap-2 [&_svg]:text-[#a1d8b6]">
            <li><ChartNoAxesCombined size={18} aria-hidden="true" /> Daily and monthly reports</li>
            <li><ShieldCheck size={18} aria-hidden="true" /> A private reading history</li>
          </ul>
        </div>
      </aside>
      <main className="grid place-content-center bg-white p-9 max-[820px]:content-start max-[820px]:px-6 max-[820px]:py-11">
        <div className="mb-[50px] hidden max-[820px]:block"><Brand /></div>
        <div className="w-[min(100%,390px)]">
          <h1 className="text-[clamp(2rem,4vw,2.8rem)] tracking-[-.065em]">{register ? 'Create your account' : 'Welcome back'}</h1>
          <p className="mt-2 mb-7 text-muted">{register ? 'Set up your personal glucose tracker.' : 'Sign in to see your glucose readings.'}</p>
          <form noValidate onSubmit={submit} className="form-stack">
            {register && <div className="field">
              <label htmlFor="auth-name">Full name</label>
              <input id="auth-name" name="name" autoComplete="name" maxLength={100} required {...fieldState('name')} />
              {fieldError('name')}
            </div>}
            <div className="field">
              <label htmlFor="auth-email">Email address</label>
              <input id="auth-email" name="email" type="email" autoComplete="email" spellCheck={false} maxLength={254} required {...fieldState('email')} />
              {fieldError('email')}
            </div>
            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <div className="relative [&>input]:pr-12">
                <input id="auth-password" name="password" type={visible ? 'text' : 'password'} autoComplete={register ? 'new-password' : 'current-password'} required {...fieldState('password')} />
                <button type="button" className="icon-button absolute top-0 right-0" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>
                  {visible ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
                </button>
              </div>
              {fieldError('password')}
              {register && !errors.password && <span className="field-hint">Use at least 8 characters.</span>}
            </div>
            {notice && <p className="notice error-notice" role="alert">{notice}</p>}
            <button className="button primary mt-0.5 min-h-12 w-full justify-between" disabled={saving}>
              {saving ? (register ? 'Creating account…' : 'Signing in…') : (register ? 'Create account' : 'Sign in')}
              {!saving && <ArrowRight size={17} aria-hidden="true" />}
            </button>
          </form>
          <p className="mt-5 text-sm text-muted [&>a]:font-bold [&>a]:underline [&>a]:underline-offset-3">{register ? 'Already have an account?' : 'New to Sweety?'}{' '}
            <Link to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create an account'}</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
