import { useNavigate } from 'react-router-dom';
import AuthForm from './AuthForm.jsx';
import { useAuth } from './AuthContext.jsx';
export default function Login() {
  const { login } = useAuth(), go = useNavigate();
  return <AuthForm key="login" tab="login" action="Sign in"
    fields={[{ name: 'identifier', label: 'Email or username', placeholder: 'you@gmail.com or your_username', autoComplete: 'username', autoCapitalize: 'none', spellCheck: false },
      { name: 'password', label: 'Password', type: 'password', placeholder: '••••••••', autoComplete: 'current-password' }]}
    onSubmit={async v => { await login(v); go('/'); }} />;
}
