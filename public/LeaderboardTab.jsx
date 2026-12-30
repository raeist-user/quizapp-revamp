import { useState } from 'react';
export default function LeaderboardTab({ name }) {
  const [period, setPeriod] = useState('Today');
  return (<>
    <div className="seg">{['Today', 'Week', 'All-time'].map(p => <button key={p} className={p === period ? 'sel' : ''} onClick={() => setPeriod(p)}>{p}</button>)}</div>
    <div className="card row me"><span className="av">—</span><b>{name}</b><b className="end">0 pts</b></div>
    <p className="muted">No scores yet for this period.</p>
  </>);
}
