import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import Logo from '../components/Logo.jsx';
import Input from '../components/Input.jsx';
import Button from '../components/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ identifier: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(form.identifier, form.password);
      navigate('/app');
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  };

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <Logo />
        <h1>Welcome back</h1>
        <p>Sign in with your email or username.</p>
        {error && <div className="alert error">{error}</div>}
        <Input label="Email or username" value={form.identifier} onChange={(e) => setForm({ ...form, identifier: e.target.value })} required />
        <Input label="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        <Button disabled={loading}>{loading ? 'Signing in...' : 'Login'}</Button>
        <small>No account? <Link to="/register">Create one</Link></small>
      </form>
    </main>
  );
}
