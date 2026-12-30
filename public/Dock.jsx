import { useLayoutEffect, useRef, useState } from 'react';
const tabs = [
  ['lb', 'Leaderboard', <svg viewBox="0 0 24 24" aria-hidden="true"><g className="cup"><path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4c0 4 2 5 4 5M16 6h4c0 4-2 5-4 5M12 14v6M8 20h8"/></g><path className="spark" d="M3 16v3M1.500 17.500h3M21 15v3M19.500 16.500h3"/></svg>],
  ['home', 'Home', <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 10v10h12V10"/><path className="roof" d="M3 11.500L12 4l9 7.500"/><path className="door" pathLength="1" d="M10 20v-5h4v5"/></svg>],
  ['chat', 'Chat', <svg viewBox="0 0 24 24" aria-hidden="true"><path className="bubble" d="M4 5h16v11H9l-5 4z"/><path className="dot" d="M8.500 10.500h.01"/><path className="dot" d="M12 10.500h.01"/><path className="dot" d="M15.500 10.500h.01"/></svg>],
  ['profile', 'Settings', <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 17h16"/><circle className="k1" cx="15" cy="7" r="2.500"/><circle className="k2" cx="9" cy="17" r="2.500"/></svg>],
];
export default function Dock({ tab, onChange }) {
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
