import { useEffect, useState } from 'react';
export default function ThemeToggle() {
  const [theme, setTheme] = useState(() => localStorage.getItem('sc-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('sc-theme', theme); }, [theme]);
  return <button className="theme" aria-label="Switch dark mode" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>◐</button>;
}
