const Icon = ({ d }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
const cap = 'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5';
export default function HomeTab({ teacher, open }) {
  return (<>
    <section className="card hero">
      <div className="head"><div className="ico"><Icon d={cap} /></div><div><h2>Live Quiz</h2><p className="state"><i />No session open</p></div></div>
      <button className="join" disabled><Icon d={cap} />{teacher ? 'Start Session' : 'Join Session'}</button>
    </section>
    <div className="tiles">
      <button className="card" onClick={() => open('reg')}><span className="ico"><Icon d="M8 4H5v17h14V4h-3M8 3h8v4H8zM8 12h8M8 16h5" /></span>Regular Test</button>
      <button className="card" onClick={() => open('syl')}><span className="ico"><Icon d="M3 6h6l2 3h10v11H3z" /></span>Syllabus Test</button>
    </div>
    <div className="card"><b>Notice from Host</b><p className="muted">No notices yet.</p></div>
  </>);
}
