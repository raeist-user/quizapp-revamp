import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
export default function Home() {
  const { user, loading, logout } = useAuth();
  if (loading) return <p className="muted">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  return <section className="card stack"><h1>Welcome, {user.name}</h1><p className="muted">Your dashboard is the next screen we build.</p><button className="btn ghost" onClick={logout}>Log out</button></section>;
}
