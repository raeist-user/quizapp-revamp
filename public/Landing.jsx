import { Link } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
export default function Landing() {
  const { user, logout } = useAuth();
  if (user) return (
    <section className="card stack"><h1>Welcome, {user.name}</h1><p className="muted">Your dashboard is the next screen we build.</p><button className="btn ghost" onClick={logout}>Log out</button></section>
  );
  return (<>
    <section className="card stack">
      <h1>Live quizzes and tests for your class</h1>
      <p className="muted">Join your teacher’s session, take tests at home and see where you rank.</p>
      <Link className="btn" to="/login">Log in</Link>
      <Link className="btn ghost" to="/register">Create account</Link>
    </section>
    <div className="tiles">
      <div className="card"><b>Regular tests</b><p className="muted">Practise when you’re ready.</p></div>
      <div className="card"><b>Syllabus tests</b><p className="muted">Chapter by chapter.</p></div>
    </div>
  </>);
}
