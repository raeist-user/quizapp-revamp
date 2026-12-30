import { useState } from 'react';
export default function TestScreen({ syllabus, teacher, back }) {
  const [done, setDone] = useState(false);
  return (<>
    <button className="card row" onClick={back}>‹ Back</button>
    <div className="seg">{['Available', 'Attempted'].map((t, i) => <button key={t} className={done === !!i ? 'sel' : ''} onClick={() => setDone(!!i)}>{t}</button>)}</div>
    <div className="card muted">{done ? 'No attempted tests yet.' : `No ${syllabus ? 'syllabus' : 'regular'} tests ${teacher ? 'created' : 'available'} yet.`}</div>
  </>);
}
