import { Link, useNavigate } from 'react-router-dom';
import AuthForm from './AuthForm.jsx';
import { useAuth } from './AuthContext.jsx';
export default function Login() {
  const { login } = useAuth(), go = useNavigate();
  return <AuthForm title="Log in" action="Log in"
    fields={[{ name: 'identifier', label: 'Username or email', autoComplete: 'username' }, { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password' }]}
    onSubmit={async v => { await login(v); go('/'); }}
    footer={<p className="muted">New here? <Link to="/register">Create account</Link></p>} />;
}
