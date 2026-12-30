import { createContext, useContext, useEffect, useState } from 'react';
import * as api from './api.js';
const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [pending, setPending] = useState(null);
  const [loading, setLoading] = useState(() => !!localStorage.getItem('sc-token'));
  useEffect(() => {
    const t = localStorage.getItem('sc-token');
    if (t) api.me(t).then(d => setUser(d.user)).catch(() => {}).finally(() => setLoading(false));
  }, []);
  const login = async body => { const d = await api.login(body); localStorage.setItem('sc-token', d.token); setUser(d.user); };
  const logout = () => { localStorage.removeItem('sc-token'); setUser(null); };
  return <Ctx.Provider value={{ user, loading, login, logout, pending, setPending }}>{children}</Ctx.Provider>;
}
