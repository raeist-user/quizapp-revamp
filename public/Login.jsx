import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthForm from './AuthForm.jsx';
import { useAuth } from './AuthContext.jsx';
import * as api from './api.js';
export default function Login() {
  const { login, pending, setPending } = useAuth(), go = useNavigate();
  const [approved, setApproved] = useState(false);
  useEffect(() => {
    setApproved(false);
    if (!pending) return;
    let on = true, timer;
    const check = () => api.login(pending)
      .then(() => on && setApproved(true))
      .catch(() => { if (on) timer = setTimeout(check, 8000); });
    check();
    return () => { on = false; clearTimeout(timer); };
  }, [pending]);
  const locked = name => pending && { defaultValue: pending[name], readOnly: true };
  return <AuthForm key={pending ? 'locked' : 'login'} tab="login" waiting={!!pending && !approved}
    action={!pending ? 'Sign in' : approved ? 'Approved! Click here' : 'Waiting for approval'}
    fields={[{ name: 'identifier', label: 'Email or username', placeholder: 'you@gmail.com or your_username', autoComplete: 'username', autoCapitalize: 'none', spellCheck: false, ...locked('identifier') },
      { name: 'password', label: 'Password', type: 'password', placeholder: '••••••••', autoComplete: 'current-password', ...locked('password') }]}
    onSubmit={async v => { await login(v); setPending(null); go('/'); }}>
    {pending && <button type="button" className="link" onClick={() => setPending(null)}>Use a different account</button>}
  </AuthForm>;
}
