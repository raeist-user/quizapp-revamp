import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Field from './Field.jsx';
let lastHeight, lastTab;
export default function AuthForm({ tab, fields, action, onSubmit, waiting, children }) {
  const pill = useRef(), card = useRef(), form = useRef();
  const [ready, setReady] = useState(false);
  const check = () => setReady(form.current.checkValidity());
  useLayoutEffect(() => {
    const el = card.current;
    check();
    if (lastHeight) el.animate?.([{ height: lastHeight + 'px' }, { height: el.offsetHeight + 'px' }], { duration: 300, easing: 'ease' });
    if (lastTab && lastTab !== tab) pill.current.animate?.([{ transform: `translateX(${tab === 'login' ? 100 : 0}%)` }, { transform: `translateX(${tab === 'login' ? 0 : 100}%)` }], { duration: 350, easing: 'cubic-bezier(.4,0,.2,1)' });
    lastTab = tab;
    return () => { lastHeight = el.offsetHeight; };
  }, []);
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const submit = async e => {
    e.preventDefault(); setBusy(true); setMsg('');
    try { setMsg(await onSubmit(Object.fromEntries(new FormData(e.target))) || ''); }
    catch (err) { setMsg(err.message); }
    setBusy(false);
  };
  return (
    <div className="auth-page">
      <div className="card auth-box" ref={card}>
        <h1>Shadab Coaching Centre</h1>
        <nav className="auth-tabs">
          <i ref={pill} className={`pill ${tab}`} />
          <Link to="/login" className={tab === 'login' ? 'active' : ''}>Sign in</Link>
          <Link to="/register" className={tab === 'register' ? 'active' : ''}>Register</Link>
        </nav>
        <form className="stack" ref={form} onInput={check} onSubmit={submit}>
          {fields.map(f => <Field key={f.name} {...f} />)}
          {msg && <p role="status" className="note">{msg}</p>}
          <button className="btn" disabled={busy || waiting || !ready}>{busy ? 'Please wait…' : action}</button>
          {children}
        </form>
      </div>
    </div>
  );
}
