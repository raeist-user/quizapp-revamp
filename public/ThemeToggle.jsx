import { useEffect, useState } from 'react';
export default function ThemeToggle() {
  const [theme, setTheme] = useState(() => localStorage.getItem('sc-mode') || 'light');
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('sc-mode', theme); }, [theme]);
  return <button className="theme" aria-label="Switch dark mode" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>◐</button>;
}
