import { Link } from 'react-router-dom';
import AuthForm from './AuthForm.jsx';
import { register } from './api.js';
export default function Register() {
  return <AuthForm title="Create account" action="Send request"
    fields={[{ name: 'name', label: 'Full name', maxLength: 50 }, { name: 'username', label: 'Username', autoComplete: 'username' }, { name: 'password', label: 'Password', type: 'password', minLength: 6, autoComplete: 'new-password' }]}
    onSubmit={async v => (await register(v)).message}
    footer={<p className="muted">Already approved? <Link to="/login">Log in</Link></p>} />;
}
