import { useEffect } from 'react';
import { useLayoutEffect, useRef, useState } from 'react';
import { request, useData, useAuth, SettingsForm } from './utilities.jsx';

/* ── Dock.jsx ── */
const tabs = [
  ['lb', 'Leaderboard', <svg viewBox="0 0 24 24" aria-hidden="true"><g className="cup"><path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4c0 4 2 5 4 5M16 6h4c0 4-2 5-4 5M12 14v6M8 20h8"/></g><path className="spark" d="M3 16v3M1.500 17.500h3M21 15v3M19.500 16.500h3"/></svg>],
  ['home', 'Home', <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 10v10h12V10"/><path className="roof" d="M3 11.500L12 4l9 7.500"/><path className="door" pathLength="1" d="M10 20v-5h4v5"/></svg>],
  ['chat', 'Chat', <svg viewBox="0 0 24 24" aria-hidden="true"><path className="bubble" d="M4 5h16v11H9l-5 4z"/><path className="dot" d="M8.500 10.500h.01"/><path className="dot" d="M12 10.500h.01"/><path className="dot" d="M15.500 10.500h.01"/></svg>],
  ['profile', 'Settings', <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 17h16"/><circle className="k1" cx="15" cy="7" r="2.500"/><circle className="k2" cx="9" cy="17" r="2.500"/></svg>],
];
export function Dock({ tab, onChange }) {
  const nav = useRef(null);
  const [pos, setPos] = useState({ width: 0 });
  useLayoutEffect(() => {
    const move = () => { const b = nav.current.querySelector('button.on'); if (b) setPos({ width: b.offsetWidth, transform: `translateX(${b.offsetLeft}px)` }); };
    move();
    addEventListener('resize', move);
    return () => removeEventListener('resize', move);
  }, [tab]);
  return (
    <nav ref={nav} data-s="dock">
      <span id="ind" style={pos} />
      {tabs.map(([id, label, icon]) => <button key={id} aria-label={label} className={tab === id ? 'on' : ''} onClick={() => onChange(id)}>{icon}</button>)}
    </nav>
  );
}

/* ── HomeTab.jsx ── */
const Icon = ({ d }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
const cap = 'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5';
export function HomeTab({ teacher, open }) {
  return (<>
    <section className="card hero">
      <div className="head"><div className="ico"><Icon d={cap} /></div><div><h2>Live Quiz</h2><p className="state"><i />No session open</p></div></div>
      <button className="join" disabled><Icon d={cap} />{teacher ? 'Start Session' : 'Join Session'}</button>
    </section>
    <div className="tiles">
      <button className="card" onClick={() => open('reg')}><span className="ico"><Icon d="M8 4H5v17h14V4h-3M8 3h8v4H8zM8 12h8M8 16h5" /></span>Regular Test</button>
      <button className="card" onClick={() => open('syl')}><span className="ico"><Icon d="M3 6h6l2 3h10v11H3z" /></span>Syllabus Test</button>
    </div>
    <Notice />
    <ScreenTimer onClick={() => open('usage')} />
    {teacher && <button className="card row" onClick={() => open('panel')}><b>⚙️ Control Panel</b><b className="end">›</b></button>}
  </>);
}

/* ── TestScreen.jsx ── */
export function TestScreen({ syllabus, teacher, back }) {
  const [done, setDone] = useState(false);
  return (<>
    <button className="card row" onClick={back}>‹ Back</button>
    <div className="seg">{['Available', 'Attempted'].map((t, i) => <button key={t} className={done === !!i ? 'sel' : ''} onClick={() => setDone(!!i)}>{t}</button>)}</div>
    <div className="card muted">{done ? 'No attempted tests yet.' : `No ${syllabus ? 'syllabus' : 'regular'} tests ${teacher ? 'created' : 'available'} yet.`}</div>
  </>);
}

/* ── LeaderboardTab.jsx ── */
export function LeaderboardTab({ name }) {
  const [period, setPeriod] = useState('Today');
  return (<>
    <div className="seg">{['Today', 'Week', 'All-time'].map(p => <button key={p} className={p === period ? 'sel' : ''} onClick={() => setPeriod(p)}>{p}</button>)}</div>
    <div className="card row me"><span className="av">—</span><b>{name}</b><b className="end">0 pts</b></div>
    <p className="muted">No scores yet for this period.</p>
  </>);
}

/* ── ChatTab.jsx ── */
export function ChatTab() {
  const [list, setList] = useState([]), [text, setText] = useState('');
  const send = e => { e.preventDefault(); if (text.trim()) setList([...list, text.trim()]); setText(''); };
  return (<>
    <p className="muted">Preview: messages aren’t sent or saved yet.</p>
    {list.map((m, i) => <div className="msg mine" key={i}><div className="card">{m}</div></div>)}
    <form id="send" onSubmit={send}><input aria-label="Message" placeholder="Message #Chatbox" value={text} onChange={e => setText(e.target.value)} /><button>Send</button></form>
  </>);
}

/* ── ProfileSection.jsx ── */
export const colors = ['#A3E635', '#38BDF8', '#F472B6', '#FB923C', '#C084FC', '#F87171', '#2DD4BF', '#FACC15'];
export function ProfileSection({ color, setColor }) {
  const { user, update } = useAuth();
  const save = async v => {
    const out = [];
    for (const [key, url, body] of [['name', '/update-name', { displayName: v.name.trim() }], ['username', '/update-username', { username: v.username.trim().toLowerCase() }]]) {
      if (v[key].trim() === (user[key] || '')) continue;
      const d = await request(url, body);
      update(d);
      out.push(d.message || (d.token ? 'Saved' : 'Sent to your teacher for approval'));
    }
    return out.join(' · ') || 'No changes';
  };
  return (<>
    <div className="card"><b>Profile color</b><div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
      {[null, ...colors].map(c => <button key={c || 'none'} aria-label={c ? `Color ${c}` : 'Default color'} onClick={() => setColor(c)} style={{ width: 34, height: 34, borderRadius: 12, background: c || 'var(--faint)', border: color === c ? '3px solid var(--ink)' : '1px solid var(--edge)' }} />)}
    </div></div>
    <SettingsForm action="Save changes" onSubmit={save} fields={[{ name: 'name', label: 'Display name', defaultValue: user.name, maxLength: 32 }, { name: 'username', label: 'Username', defaultValue: user.username, autoCapitalize: 'none' }]} />
  </>);
}

/* ── OverviewSection.jsx ── */
export function OverviewSection() {
  const { data, error } = useData('/sessions');
  if (!data) return <p className="muted">{error || 'Loading…'}</p>;
  const h = data.history;
  if (!h.length) return <div className="card muted">No sessions yet. Complete a quiz to see your stats here.</div>;
  const sum = k => h.reduce((s, e) => s + (e[k] || 0), 0);
  const fast = h.map(e => e.fastestMs).filter(v => v > 0);
  const best = Math.max(...h.map(e => e.score || 0));
  const stats = [['Sessions', h.length], ['Accuracy', sum('total') ? Math.round(sum('correct') / sum('total') * 100) + '%' : '—'], ['Best score', best], ['Fastest', fast.length ? (Math.min(...fast) / 1000).toFixed(1) + 's' : '—']];
  return (<>
    <div className="tiles">{stats.map(([l, v]) => <div className="card" key={l}><small className="muted">{l}</small><h2>{v}</h2></div>)}</div>
    <div className="card"><b>Recent scores</b><div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 90, marginTop: 12 }}>
      {h.slice(0, 12).reverse().map((e, i) => <span key={i} title={e.score} style={{ flex: 1, borderRadius: 4, background: 'var(--accent)', height: `${Math.max(4, (e.score || 0) / (best || 1) * 100)}%` }} />)}
    </div></div>
  </>);
}

/* ── HistorySection.jsx ── */
export function HistorySection() {
  const { data, error } = useData('/sessions');
  if (!data) return <p className="muted">{error || 'Loading…'}</p>;
  if (!data.history.length) return <div className="card muted">No sessions recorded yet.</div>;
  const best = Math.max(...data.history.map(e => e.score || 0));
  return data.history.map((e, i) => (
    <div className="card row" key={i}>
      <div><b>{new Date(e.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</b>
        <small>{e.correct}/{e.total} correct{e.rank ? ` · #${e.rank}${e.participants ? ` of ${e.participants}` : ''}` : ''}{best > 0 && e.score === best ? ' · Personal best' : ''}</small></div>
      <b className="end">{e.score} pts</b>
    </div>
  ));
}

/* ── UsageSection.jsx ── */
const time = s => (s >= 3600 ? `${Math.floor(s / 3600)} hr ` : '') + `${Math.floor(s % 3600 / 60)} min`;
export function UsageSection() {
  const { data, error } = useData('/usage/me');
  if (!data) return <p className="muted">{error || 'Loading…'}</p>;
  const days = [...data.days].reverse(), max = Math.max(60, ...days.map(d => d.seconds));
  return (<>
    <div className="tiles">{[['Today', time(data.days[0].seconds)], ['Daily average', time(days.reduce((a, d) => a + d.seconds, 0) / days.length)]].map(([l, v]) => <div className="card" key={l}><small className="muted">{l}</small><b style={{ display: 'block' }}>{v}</b></div>)}</div>
    <div className="card"><b>Last 7 days</b><div className="bars">{days.map((d, i) => <div key={d.day}><small>{Math.round(d.seconds / 60)}m</small><i style={{ height: `${d.seconds / max * 70}%` }} /><small>{i === days.length - 1 ? 'Today' : new Date(d.day + 'T00:00').toLocaleDateString(undefined, { weekday: 'short' })}</small></div>)}</div></div>
  </>);
}

/* ── screen timer ── */
export function ScreenTimer({ onClick }) {
  const { data } = useData('/usage/me');
  const [extra, setExtra] = useState(0);
  useEffect(() => { const id = setInterval(() => document.hidden || setExtra(x => x + 1), 1000); return () => clearInterval(id); }, []);
  const s = Math.floor((data?.days[0].seconds || 0) + extra);
  return <button className="card row" onClick={onClick}><span className="ring" style={{ background: `conic-gradient(var(--accent) ${s % 60 * 6}deg, var(--edge) 0)` }} /><div><small>Used today</small><b>{data ? `${time(s)} ${s % 60} s` : '…'}</b></div><b className="end">›</b></button>;
}

/* ── control panel ── */
const boxes = [['join', 'Join requests', '/admin/join-requests'], ['update', 'Update requests', '/admin/update-requests'], ['notice', 'Global notice', '/notice'], ['users', 'Registered users', '/admin/users']];
export function ControlPanel() {
  const [tab, setTab] = useState('join'), [data, setData] = useState({}), [msg, setMsg] = useState('');
  const load = () => boxes.forEach(([id, , url]) => request(url).then(d => setData(o => ({ ...o, [id]: d }))).catch(e => setMsg(e.message)));
  useEffect(load, []);
  const list = d => (Array.isArray(d) ? d : Object.values(d || {}).find(Array.isArray) || []);
  const act = (url, body) => request(url, body).then(() => { setMsg('Done'); load(); }).catch(e => setMsg(e.message));
  const send = e => { e.preventDefault(); const text = new FormData(e.target).get('text'); act('/notice', { text, message: text, notice: text }); };
  const [, , url] = boxes.find(b => b[0] === tab), rows = list(data[tab]);
  const current = data.notice?.text ?? data.notice?.notice ?? data.notice?.message ?? '';
  return (<>
    <div className="tiles">{boxes.map(([id, label]) => <button key={id} className="card" onClick={() => { setTab(id); setMsg(''); }} style={id === tab ? { borderColor: 'var(--accent)' } : undefined}>{label}{id !== 'notice' && <small className="muted" style={{ display: 'block' }}>{list(data[id]).length}</small>}</button>)}</div>
    {msg && <p className="note">{msg}</p>}
    {tab === 'notice' ? <form className="card stack" key={current} onSubmit={send}><textarea name="text" rows="3" defaultValue={current} aria-label="Notice" style={{ font: 'inherit', color: 'var(--ink)', background: 'var(--bg)', border: '2px solid var(--edge)', borderRadius: 12, padding: 12 }} /><button className="btn">Save notice</button></form>
      : rows.length ? rows.map(r => { const id = r.id || r._id; return <div className="card row" key={id}><div><b>{r.name || r.userName || r.currentName}</b><small>{tab === 'update' ? `${r.type || r.field || 'Change'} → ${r.newValue || r.value || r.newName || r.newUsername || ''}` : [r.email, r.username && '@' + r.username].filter(Boolean).join(' · ')}</small></div>
        {tab !== 'users' && <span className="end" style={{ display: 'flex', gap: 6 }}><button className="btn" onClick={() => act(`${url}/${id}/approve`, {})}>✓</button><button className="btn ghost" aria-label="Reject" onClick={() => act(`${url}/${id}/reject`, {})}>✕</button></span>}</div>; })
      : <div className="card muted">{data[tab] ? 'Nothing here' : 'Loading…'}</div>}
  </>);
}

/* ── notice ── */
export function Notice() {
  const { data } = useData('/notice');
  return <div className="card"><b>Notice from Host</b><p className="muted">{data?.text || data?.notice || data?.message || 'No notices yet.'}</p></div>;
}

/* ── AccountSection.jsx ── */
export function AccountSection({ logout }) {
  const save = async (v, form) => {
    if (v.next !== v.again) return 'New passwords don’t match';
    await request('/change-password', { currentPassword: v.current, newPassword: v.next });
    form.reset();
    return 'Password updated';
  };
  const f = (name, label) => ({ name, label, type: 'password', minLength: name === 'current' ? undefined : 6 });
  return (<>
    <SettingsForm action="Update password" onSubmit={save} fields={[f('current', 'Current password'), f('next', 'New password'), f('again', 'Confirm new')]} />
    <button className="card row" onClick={logout}>Sign out</button>
  </>);
}

/* ── SettingsTab.jsx ── */
document.documentElement.dataset.layout = localStorage.getItem('sc-layout') || 'modern';
const Glyph = ({ d }) => <span className="av"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg></span>;
const Row = ({ icon, title, sub, end = '›', danger, onClick }) => (
  <button className="card row" onClick={onClick} style={danger ? { color: '#e5484d' } : undefined}>
    <Glyph d={icon} /><div><b>{title}</b>{sub && <small>{sub}</small>}</div><b className="end">{end}</b>
  </button>
);
const sections = [
  ['Profile', 'Display name, username & color', ProfileSection, 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20c0-8 14-8 14 0'],
  ['Overview', 'Stats, charts & activity', OverviewSection, 'M4 4v16h16M8 15l3-4 3 3 4-6'],
  ['History', 'Past session results', HistorySection, 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01'],
  ['App usage', 'Time spent in the app', UsageSection, 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2'],
  ['Account', 'Password & sign out', AccountSection, 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3'],
];
export function SettingsTab({ user, logout, teacher, setTeacher }) {
  const key = 'sc-avatar-color:' + (user.id || user.username);
  const [open, setOpen] = useState(null);
  const [color, set] = useState(() => localStorage.getItem(key));
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme);
  const [layout, setLayout] = useState(() => document.documentElement.dataset.layout);
  const [fetching, setFetching] = useState(false);
  const setColor = c => { c ? localStorage.setItem(key, c) : localStorage.removeItem(key); set(c); };
  const apply = (name, store, value, update) => { document.documentElement.dataset[name] = value; localStorage.setItem(store, value); update(value); };
  const refresh = () => { setFetching(true); setTimeout(() => location.reload(), 600); };
  const hero = <div className="card row"><span className="av" style={color ? { background: color, color: '#0e0e12' } : undefined}>{user.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}</span><div><b>{user.name}</b><small>{[user.email, user.username && '@' + user.username].filter(Boolean).join(' · ')}</small></div></div>;
  if (open) {
    const [title, , Section] = sections.find(s => s[0] === open);
    return <>{hero}<button className="card row" onClick={() => setOpen(null)}>‹ Back</button><h2>{title}</h2><Section color={color} setColor={setColor} logout={logout} /></>;
  }
  return (<>
    {hero}
    {sections.map(([title, sub, , icon]) => <Row key={title} icon={icon} title={title} sub={sub} onClick={() => setOpen(title)} />)}
    <Row icon="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" title="Dark mode" end={theme === 'dark' ? 'On' : 'Off'} onClick={() => apply('theme', 'sc-mode', theme === 'dark' ? 'light' : 'dark', setTheme)} />
    <Row icon="M4 4h16v16H4zM4 15h16" title="Toggle layout" end={layout === 'classic' ? 'Classic' : 'Modern'} onClick={() => apply('layout', 'sc-layout', layout === 'classic' ? 'modern' : 'classic', setLayout)} />
    <Row icon="M20 11a8 8 0 0 0-14-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4l2-2M20 20v-5h-5" title={fetching ? 'Fetching updates…' : 'Fetch updates'} end="" onClick={refresh} />
    {user.role === 'host' && <div className="card"><b>View as</b><div className="seg">{['Student', 'Teacher'].map((r, i) => <button key={r} className={teacher === !!i ? 'sel' : ''} onClick={() => setTeacher(!!i)}>{r}</button>)}</div></div>}
    <Row icon="M10 4H5v16h5M14 8l4 4-4 4M8 12h10" title="Sign out" end="" danger onClick={logout} />
  </>);
}
