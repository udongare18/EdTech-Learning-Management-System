import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../services/api.js';
import Notice from '../components/Notice.jsx';
import Icon from '../components/Icon.jsx';
import { getRegistrationErrors, passwordRequirements } from '../services/registrationValidation.js';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      const user = await login(Object.fromEntries(new FormData(event.currentTarget)));
      navigate(user.role === 'ADMIN' ? '/admin' : '/dashboard');
    } catch (requestError) { setError(getErrorMessage(requestError)); }
    finally { setBusy(false); }
  }
  return <AuthForm title="Welcome back" subtitle="Sign in to continue learning." onSubmit={submit} error={error} busy={busy} submitText="Sign in">
    <label>Email<input name="email" type="email" required autoComplete="email" /></label>
    <label>Password<input name="password" type="password" required autoComplete="current-password" /></label>
    <p className="form-note">New to Learnwell? <Link to="/register">Create an account</Link></p>
  </AuthForm>;
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [values, setValues] = useState({ name: '', email: '', password: '', confirmPassword: '', role: 'STUDENT', adminInviteCode: '' });
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState('');
  const [serverErrors, setServerErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const validationErrors = getRegistrationErrors(values);

  function updateField(field, value) {
    setValues(current => {
      const next = { ...current, [field]: value };
      if (field === 'role' && value === 'STUDENT') next.adminInviteCode = '';
      return next;
    });
    setServerError('');
    setServerErrors(current => ({ ...current, [field]: undefined, ...(field === 'role' ? { adminInviteCode: undefined } : {}) }));
  }

  function showFieldError(field) {
    return (submitted || touched[field]) ? (validationErrors[field] || serverErrors[field]) : '';
  }

  function onBlur(field) {
    setTouched(current => ({ ...current, [field]: true }));
  }

  async function submit(event) {
    event.preventDefault();
    if (submitting) return;
    setSubmitted(true);
    setServerError('');
    const errors = getRegistrationErrors(values);
    if (Object.keys(errors).length) return;
    setSubmitting(true);
    setBusy(true);
    try {
      const user = await register({
        ...values,
        name: values.name.trim(),
        email: values.email.trim().toLowerCase()
      });
      navigate(user.role === 'ADMIN' ? '/admin' : '/dashboard');
    } catch (requestError) {
      const message = getErrorMessage(requestError);
      const lowerMessage = message.toLowerCase();
      const field = lowerMessage.includes('email address already exists') ? 'email'
        : lowerMessage.includes('invitation code') ? 'adminInviteCode'
          : lowerMessage.includes('passwords do not match') || lowerMessage.includes('confirm your password') ? 'confirmPassword'
            : lowerMessage.includes('full name') ? 'name'
              : lowerMessage.includes('email address') ? 'email'
                : lowerMessage.includes('password') ? 'password'
                  : lowerMessage.includes('account type') ? 'role'
                    : '';
      if (field) {
        setServerErrors(current => ({ ...current, [field]: message }));
        setServerError('');
      } else {
        setServerError(message);
      }
    }
    finally { setBusy(false); setSubmitting(false); }
  }
  return <AuthForm title="Start learning" subtitle="Create your free Learnwell account." onSubmit={submit} error={serverError} busy={busy} submitText="Create account">
    <Field label="Full name" name="name" required error={showFieldError('name')}>
      <input id="register-name" name="name" autoComplete="name" required value={values.name} onChange={event => updateField('name', event.target.value)} onBlur={() => onBlur('name')} aria-invalid={Boolean(showFieldError('name'))} aria-describedby={showFieldError('name') ? 'register-name-error' : undefined} />
    </Field>
    <Field label="Email address" name="email" required error={showFieldError('email')}>
      <input id="register-email" name="email" type="email" autoComplete="email" required value={values.email} onChange={event => updateField('email', event.target.value)} onBlur={() => onBlur('email')} aria-invalid={Boolean(showFieldError('email'))} aria-describedby={showFieldError('email') ? 'register-email-error' : undefined} />
    </Field>
    <Field label="Password" name="password" required error={showFieldError('password')}>
      <div className={`password-input${showFieldError('password') ? ' invalid' : ''}`}><input id="register-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required value={values.password} onChange={event => updateField('password', event.target.value)} onBlur={() => onBlur('password')} aria-invalid={Boolean(showFieldError('password'))} aria-describedby={`password-requirements${showFieldError('password') ? ' register-password-error' : ''}`} /><button className="password-toggle" type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}><Icon name={showPassword ? 'eyeOff' : 'eye'} size={17} /></button></div>
      <ul className="password-checklist" id="password-requirements" aria-label="Password requirements">{passwordRequirements.map(item => {
        const satisfied = item.test(values.password);
        return <li className={satisfied ? 'satisfied' : ''} key={item.label}><span className="requirement-icon">{satisfied ? <Icon name="check" size={11} /> : '·'}</span>{item.label}</li>;
      })}</ul>
      <small className="password-limit-note">Passwords can contain up to 72 UTF-8 bytes.</small>
    </Field>
    <Field label="Confirm password" name="confirmPassword" required error={showFieldError('confirmPassword')}>
      <div className={`password-input${showFieldError('confirmPassword') ? ' invalid' : ''}`}><input id="register-confirm-password" name="confirmPassword" type={showConfirmPassword ? 'text' : 'password'} autoComplete="new-password" required value={values.confirmPassword} onChange={event => updateField('confirmPassword', event.target.value)} onBlur={() => onBlur('confirmPassword')} aria-invalid={Boolean(showFieldError('confirmPassword'))} aria-describedby={showFieldError('confirmPassword') ? 'register-confirmPassword-error' : undefined} /><button className="password-toggle" type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}><Icon name={showConfirmPassword ? 'eyeOff' : 'eye'} size={17} /></button></div>
    </Field>
    <Field label="Account type" name="role" required error={showFieldError('role')}>
      <select id="register-role" name="role" required value={values.role} onChange={event => updateField('role', event.target.value)} onBlur={() => onBlur('role')} aria-invalid={Boolean(showFieldError('role'))} aria-describedby={showFieldError('role') ? 'register-role-error' : undefined}><option value="STUDENT">Student</option><option value="ADMIN">Instructor / Admin</option></select>
    </Field>
    {values.role === 'ADMIN' && <Field label="Instructor invitation code" name="adminInviteCode" required error={showFieldError('adminInviteCode')}>
      <input id="register-adminInviteCode" name="adminInviteCode" type="password" autoComplete="off" required value={values.adminInviteCode} onChange={event => updateField('adminInviteCode', event.target.value)} onBlur={() => onBlur('adminInviteCode')} aria-invalid={Boolean(showFieldError('adminInviteCode'))} aria-describedby={showFieldError('adminInviteCode') ? 'register-adminInviteCode-error' : undefined} />
    </Field>}
    <p className="form-note">Already registered? <Link to="/login">Sign in</Link></p>
  </AuthForm>;
}

function Field({ label, name, required, error, children }) {
  const errorId = `register-${name}-error`;
  return <label className="auth-field" htmlFor={`register-${name}`}><span>{label}{required && <em aria-hidden="true"> *</em>}</span>{children}{error && <small className="field-error" id={errorId} role="alert">{error}</small>}</label>;
}

function AuthForm({ title, subtitle, error, busy, submitText, onSubmit, children }) {
  return <section className="auth-layout">
    <aside className="auth-aside"><div className="auth-brand"><span className="brand-mark">L</span> learnwell<span className="brand-dot">.</span></div><div><span className="eyebrow light">LEARNING THAT MOVES WITH YOU</span><h2>Make room for what’s next.</h2><p>Build skills one focused lesson at a time, and see how far you’ve come.</p></div><span className="auth-aside-foot">A little progress adds up.</span></aside>
    <div className="auth-card">
      <div className="eyebrow">LEARNWELL ACCOUNT</div><h1>{title}</h1><p className="muted">{subtitle}</p>
      <Notice message={error} />
      <form className="form-stack" noValidate onSubmit={onSubmit}>{children}<button className="button button-primary full" disabled={busy}>{busy ? 'Creating account…' : submitText}</button></form>
    </div>
  </section>;
}
