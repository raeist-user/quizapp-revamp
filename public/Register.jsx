import AuthForm from './AuthForm.jsx';
import { register } from './api.js';
export default function Register() {
  return <AuthForm key="register" tab="register" action="Create account"
    fields={[{ name: 'name', label: 'Full name', placeholder: 'Your name', maxLength: 50, autoComplete: 'name' },
      { name: 'username', label: 'Username', placeholder: 'your_username', autoCapitalize: 'none', spellCheck: false, pattern: '[A-Za-z0-9_]{3,30}', title: 'Letters, numbers and underscores, 3 to 30 characters' },
      { name: 'password', label: 'Password (min 6 characters)', type: 'password', minLength: 6, autoComplete: 'new-password' }]}
    onSubmit={async v => (await register(v)).message} />;
}
