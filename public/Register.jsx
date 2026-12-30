import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import AuthForm from './AuthForm.jsx';
import { register, usernameFree } from './api.js';
function checkName(e) {
  const el = e.target;
  if (/\s/.test(el.value)) el.value = el.value.replace(/\s/g, '');
  const value = el.value;
  const mark = (error, msg = error) => {
    el.setCustomValidity(error);
    el.parentElement.dataset.msg = msg;
    el.parentElement.dataset.state = error === 'Checking' ? 'checking' : error ? 'bad' : /^[A-Za-z0-9_]{3,30}$/.test(el.value) ? 'ok' : '';
  };
  clearTimeout(el.timer);
  if (!/^[A-Za-z0-9_]{3,30}$/.test(value)) return mark('', '');
  mark('Checking', '');
  el.timer = setTimeout(async () => {
    let error = '';
    try { if (!(await usernameFree(value)).available) error = 'Username already taken'; }
    catch (err) { error = err.message; }
    if (el.value !== value || !el.form) return;
    mark(error);
    el.form.dispatchEvent(new Event('input', { bubbles: true }));
  }, 400);
}
export default function Register() {
  const { setPending } = useAuth(), go = useNavigate();
  return <AuthForm key="register" tab="register" action="Create account"
    fields={[{ name: 'name', label: 'Full name', placeholder: 'Your name', maxLength: 50, autoComplete: 'name' },
      { name: 'username', onInput: checkName, label: 'Username', placeholder: 'your_username', autoCapitalize: 'none', spellCheck: false, pattern: '[A-Za-z0-9_]{3,30}', title: 'Letters, numbers and underscores, 3 to 30 characters' },
      { name: 'password', label: 'Password (min 6 characters)', type: 'password', minLength: 6, autoComplete: 'new-password' }]}
    onSubmit={async v => { await register(v); setPending({ identifier: v.username, password: v.password }); go('/login'); }} />;
}
