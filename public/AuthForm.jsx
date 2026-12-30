import { useState } from 'react';
import Field from './Field.jsx';
export default function AuthForm({ title, fields, action, onSubmit, footer }) {
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const submit = async e => {
    e.preventDefault(); setBusy(true); setMsg('');
    try { setMsg(await onSubmit(Object.fromEntries(new FormData(e.target))) || ''); }
    catch (err) { setMsg(err.message); }
    setBusy(false);
  };
  return (
    <form className="card stack" onSubmit={submit}>
      <h1>{title}</h1>
      {fields.map(f => <Field key={f.name} {...f} />)}
      {msg && <p role="status" className="note">{msg}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Please wait…' : action}</button>
      {footer}
    </form>
  );
}
