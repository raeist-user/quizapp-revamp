import ThemeToggle from './ThemeToggle.jsx';
export default function SettingsTab({ user, logout, teacher, setTeacher }) {
  return (<>
    <div className="card row"><span className="av">{user.name[0].toUpperCase()}</span><div><b>{user.name}</b><small>{user.username}</small></div></div>
    <div className="card row"><b>Dark mode</b><b className="end"><ThemeToggle /></b></div>
    {user.role === 'host' && <div className="card"><b>View as</b><div className="seg">{['Student', 'Teacher'].map((r, i) => <button key={r} className={teacher === !!i ? 'sel' : ''} onClick={() => setTeacher(!!i)}>{r}</button>)}</div></div>}
    {[['Profile', 'Name and avatar colour'], ['Password', 'Change your password'], ['Overview', 'Accuracy and best score'], ['History', 'Past sessions'], ['Usage', 'Time spent in the app']].map(([t, d]) => <div className="card row" key={t}><div><b>{t}</b><small>{d} · coming soon</small></div></div>)}
    <button className="card row" onClick={logout}>Sign out</button>
  </>);
}
