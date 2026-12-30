import { useState } from 'react';
export default function ChatTab() {
  const [list, setList] = useState([]), [text, setText] = useState('');
  const send = e => { e.preventDefault(); if (text.trim()) setList([...list, text.trim()]); setText(''); };
  return (<>
    <p className="muted">Preview: messages aren’t sent or saved yet.</p>
    {list.map((m, i) => <div className="msg mine" key={i}><div className="card">{m}</div></div>)}
    <form id="send" onSubmit={send}><input aria-label="Message" placeholder="Message #Chatbox" value={text} onChange={e => setText(e.target.value)} /><button>Send</button></form>
  </>);
}
