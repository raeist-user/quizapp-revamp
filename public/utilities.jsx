import { createContext, useContext, useEffect, useState } from 'react';

/* ── api.js ── */
async function call(url, body, token) {
  const res = await fetch('/api' + url, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not reach the server');
  return data;
}
export const apiLogin = body => call('/login', body);
export const apiRegister = body => call('/register', body);
export const apiMe = token => call('/me', null, token);
export const usernameFree = name => call('/username/' + encodeURIComponent(name));

/* ── settings-api.js ── */
export async function request(url, body, method) {
  const res = await fetch('/api' + url, {
    method: method || (body ? 'POST' : 'GET'),
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('sc-token')}` },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

/* ── useData.js ── */
export function useData(url) {
  const [state, set] = useState({});
  useEffect(() => { request(url).then(data => set({ data })).catch(e => set({ error: e.message })); }, [url]);
  return state;
}

/* ── useUsagePing.js ── */
export function useUsagePing(on) {
  useEffect(() => {
    if (!on) return;
    const ping = start => document.visibilityState === 'visible' && request('/usage/ping', { start }).catch(() => {});
    const resume = () => ping(true);
    ping(true);
    const id = setInterval(() => ping(false), 60000);
    document.addEventListener('visibilitychange', resume);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', resume); };
  }, [on]);
}

/* ── AuthContext.jsx ── */
const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [pending, setPending] = useState(null);
  const [loading, setLoading] = useState(() => !!localStorage.getItem('sc-token'));
  useEffect(() => {
    const t = localStorage.getItem('sc-token');
    if (t) apiMe(t).then(d => setUser(d.user)).catch(() => {}).finally(() => setLoading(false));
  }, []);
  const login = async body => { const d = await apiLogin(body); localStorage.setItem('sc-token', d.token); setUser(d.user); };
  const logout = () => { localStorage.removeItem('sc-token'); setUser(null); };
  return <Ctx.Provider value={{ update: d => { if (d.token) localStorage.setItem('sc-token', d.token); if (d.user) setUser(u => ({ ...u, ...d.user })); }, user, loading, login, logout, pending, setPending }}>{children}</Ctx.Provider>;
}

/* ── ThemeToggle.jsx ── */
export function ThemeToggle() {
  const [theme, setTheme] = useState(() => localStorage.getItem('sc-mode') || 'light');
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('sc-mode', theme); }, [theme]);
  return <button className="theme" aria-label="Switch dark mode" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>◐</button>;
}

/* ── Field.jsx ── */
export function Field({ label, ...input }) {
  return (
    <label className="field"><input required placeholder=" " {...input} /><span>{label}</span>
      {input.name === 'username' && <svg className="mark" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="10" /><path className="yes" d="M7 12.5l3.5 3.5L17 9" /><path className="no" d="M8 8l8 8M16 8l-8 8" />
      </svg>}
    </label>
  );
}

/* ── SettingsForm.jsx ── */
export function SettingsForm({ fields, action, onSubmit }) {
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const submit = async e => {
    e.preventDefault(); setBusy(true); setMsg('');
    const form = e.target;
    try { setMsg(await onSubmit(Object.fromEntries(new FormData(form)), form)); }
    catch (err) { setMsg(err.message); }
    setBusy(false);
  };
  return <form className="card stack" onSubmit={submit}>{fields.map(f => <Field key={f.name} {...f} />)}{msg && <p role="status" className="note">{msg}</p>}<button className="btn" disabled={busy}>{action}</button></form>;
}
