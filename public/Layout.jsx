import { Link, Outlet } from 'react-router-dom';
import ThemeToggle from './ThemeToggle.jsx';
export default function Layout() {
  return (<>
    <header><Link to="/">Shadab Coaching Centre</Link><ThemeToggle /></header>
    <main><Outlet /></main>
  </>);
}
