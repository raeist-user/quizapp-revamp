import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import Dock from './Dock.jsx';
import HomeTab from './HomeTab.jsx';
import TestScreen from './TestScreen.jsx';
import LeaderboardTab from './LeaderboardTab.jsx';
import ChatTab from './ChatTab.jsx';
import SettingsTab from './SettingsTab.jsx';
import './home.css';
const titles = { home: 'Shadab Coaching Centre', lb: 'Leaderboard', chat: '#Chatbox', profile: 'Settings', reg: 'Regular Test', syl: 'Syllabus Test' };
export default function Home() {
  const { user, loading, logout } = useAuth();
  const [page, setPage] = useState('home');
  const [view, setTeacher] = useState(null);
  const teacher = view ?? user?.role === 'host';
  if (loading) return <p className="muted">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  const go = p => { setPage(p); scrollTo(0, 0); };
  return (
    <div className="app">
      <header>{titles[page]}</header>
      <main>
        {page === 'home' && <HomeTab teacher={teacher} open={go} />}
        {(page === 'reg' || page === 'syl') && <TestScreen key={page} syllabus={page === 'syl'} teacher={teacher} back={() => go('home')} />}
        {page === 'lb' && <LeaderboardTab name={user.name} />}
        {page === 'chat' && <ChatTab />}
        {page === 'profile' && <SettingsTab user={user} logout={logout} teacher={teacher} setTeacher={setTeacher} />}
      </main>
      <Dock tab={page === 'reg' || page === 'syl' ? 'home' : page} onChange={go} />
    </div>
  );
}
