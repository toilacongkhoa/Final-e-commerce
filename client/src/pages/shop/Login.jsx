import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../store/auth';
import { errorMessage } from '../../lib/api';
import Seo from '../../components/Seo';

export default function Login() {
  const login = useAuth((s) => s.login);
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const user = await login(form.email, form.password);
      navigate(user.role === 'CUSTOMER' ? '/' : '/admin');
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={onSubmit} className="card mx-auto max-w-sm space-y-4 p-6">
      <Seo title="Đăng nhập" />
      <h1 className="text-xl font-semibold">Đăng nhập</h1>
      <input className="input" type="email" placeholder="Email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      <input className="input" type="password" placeholder="Mật khẩu" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button className="btn-primary w-full" disabled={busy}>Đăng nhập</button>
      <p className="text-center text-sm">Chưa có tài khoản? <Link to="/dang-ky" className="text-brand-700">Đăng ký</Link></p>
    </form>
  );
}
