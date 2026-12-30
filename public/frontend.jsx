import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useNavigate } from 'react-router-dom';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { apiRegister, apiLogin, usernameFree, useUsagePing, useAuth, AuthProvider, ThemeToggle, Field } from './utilities.jsx';
import { UsageSection, ControlPanel, Dock, HomeTab, TestScreen, LeaderboardTab, ChatTab, SettingsTab } from './features.jsx';
import './styles.css';

/* ── Layout.jsx ── */
export function Layout() {
  return (<>
    <header><Link to="/">Shadab Coaching Centre</Link><ThemeToggle /></header>
    <main><Outlet /></main>
  </>);
}

/* ── AuthForm.jsx ── */
let lastHeight, lastTab;
export function AuthForm({ tab, fields, action, onSubmit, waiting, children }) {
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

/* ── Login.jsx ── */
export function Login() {
  const { login, pending, setPending } = useAuth(), go = useNavigate();
  const [approved, setApproved] = useState(false);
  useEffect(() => {
    setApproved(false);
    if (!pending) return;
    let on = true, timer;
    const check = () => apiLogin(pending)
      .then(() => on && setApproved(true))
      .catch(() => { if (on) timer = setTimeout(check, 8000); });
    check();
    return () => { on = false; clearTimeout(timer); };
  }, [pending]);
  const locked = name => pending && { defaultValue: pending[name], readOnly: true };
  return <AuthForm key={pending ? 'locked' : 'login'} tab="login" waiting={!!pending && !approved}
    action={!pending ? 'Sign in' : approved ? 'Approved! Click here' : 'Waiting for approval'}
    fields={[{ name: 'identifier', label: 'Email or username', placeholder: 'you@gmail.com or your_username', autoComplete: 'username', autoCapitalize: 'none', spellCheck: false, ...locked('identifier') },
      { name: 'password', label: 'Password', type: 'password', placeholder: '••••••••', autoComplete: 'current-password', ...locked('password') }]}
    onSubmit={async v => { await login(v); setPending(null); go('/'); }}>
    {pending && <button type="button" className="link" onClick={() => setPending(null)}>Use a different account</button>}
  </AuthForm>;
}

/* ── Register.jsx ── */
function checkName(e) {
  const el = e.target;
  if (/\s/.test(el.value)) el.value = el.value.replace(/\s/g, '');
  const value = el.value;
  const mark = (error, msg = error) => {
    el.setCustomValidity(error);
    el.parentElement.dataset.msg = msg;
    el.parentElement.dataset.state = error === 'Checking' ? 'checking' : error ? 'bad' : /^[A-Za-z0-9_]{3,30}$/.test(el.value) ? 'ok' : '';
  };
  clearTimeout(el.timer);
  if (!/^[A-Za-z0-9_]{3,30}$/.test(value)) return mark('', '');
  mark('Checking', '');
  el.timer = setTimeout(async () => {
    let error = '';
    try { if (!(await usernameFree(value)).available) error = 'Username already taken'; }
    catch (err) { error = err.message; }
    if (el.value !== value || !el.form) return;
    mark(error);
    el.form.dispatchEvent(new Event('input', { bubbles: true }));
  }, 400);
}
export function Register() {
  const { setPending } = useAuth(), go = useNavigate();
  return <AuthForm key="register" tab="register" action="Create account"
    fields={[{ name: 'name', label: 'Full name', placeholder: 'Your name', maxLength: 50, autoComplete: 'name' },
      { name: 'username', onInput: checkName, label: 'Username', placeholder: 'your_username', autoCapitalize: 'none', spellCheck: false, pattern: '[A-Za-z0-9_]{3,30}', title: 'Letters, numbers and underscores, 3 to 30 characters' },
      { name: 'password', label: 'Password (min 6 characters)', type: 'password', minLength: 6, autoComplete: 'new-password' }]}
    onSubmit={async v => { await apiRegister(v); setPending({ identifier: v.username, password: v.password }); go('/login'); }} />;
}

/* ── Home.jsx ── */
const titles = { home: 'Shadab Coaching Centre', lb: 'Leaderboard', chat: '#Chatbox', profile: 'Settings', usage: 'App usage', panel: 'Control Panel', reg: 'Regular Test', syl: 'Syllabus Test' };
export function Home() {
  const { user, loading, logout } = useAuth();
  const [page, setPage] = useState('home');
  const [view, setTeacher] = useState(null);
  const teacher = view ?? user?.role === 'host';
  useUsagePing(!!user);
  if (loading) return <p className="muted">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  const go = p => { setPage(p); scrollTo(0, 0); };
  return (
    <div className="app">
      <header>{titles[page]}</header>
      <main>
        {page === 'home' && <HomeTab teacher={teacher} open={go} />}
        {(page === 'reg' || page === 'syl') && <TestScreen key={page} syllabus={page === 'syl'} teacher={teacher} back={() => go('home')} />}
        {(page === 'usage' || page === 'panel') && <><button className="card row" onClick={() => go('home')}>‹ Back</button>{page === 'usage' ? <UsageSection /> : user.role === 'host' && <ControlPanel />}</>}
        {page === 'lb' && <LeaderboardTab name={user.name} />}
        {page === 'chat' && <ChatTab />}
        {page === 'profile' && <SettingsTab user={user} logout={logout} teacher={teacher} setTeacher={setTeacher} />}
      </main>
      <Dock tab={['reg', 'syl', 'usage', 'panel'].includes(page) ? 'home' : page} onChange={go} />
    </div>
  );
}

/* ── App.jsx ── */
export function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/" element={<Home />} />
      <Route element={<Layout />}>
        <Route path="*" element={<Navigate to="/" />} />
      </Route>
    </Routes>
  );
}

/* ── main.jsx ── */
document.documentElement.dataset.theme = localStorage.getItem('sc-mode') || 'light';
createRoot(document.getElementById('root')).render(<BrowserRouter><AuthProvider><App /></AuthProvider></BrowserRouter>);
