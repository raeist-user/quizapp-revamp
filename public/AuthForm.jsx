import { useState } from 'react';
import { Link } from 'react-router-dom';
import Field from './Field.jsx';
export default function AuthForm({ tab, fields, action, onSubmit }) {
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const submit = async e => {
    e.preventDefault(); setBusy(true); setMsg('');
    try { setMsg(await onSubmit(Object.fromEntries(new FormData(e.target))) || ''); }
    catch (err) { setMsg(err.message); }
    setBusy(false);
  };
  return (
    <div className="auth-page">
      <div className="card auth-box">
        <div className="ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5" /></svg></div>
        <h1>Shadab Coaching Centre</h1>
        <p className="muted">Sign in to join or host live quizzes</p>
        <nav className="auth-tabs">
          <Link to="/login" className={tab === 'login' ? 'active' : ''}>Sign in</Link>
          <Link to="/register" className={tab === 'register' ? 'active' : ''}>Register</Link>
        </nav>
        <form className="stack" onSubmit={submit}>
          {fields.map(f => <Field key={f.name} {...f} />)}
          {msg && <p role="status" className="note">{msg}</p>}
          <button className="btn" disabled={busy}>{busy ? 'Please wait…' : action}</button>
        </form>
      </div>
    </div>
  );
}
