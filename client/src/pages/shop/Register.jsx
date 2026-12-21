import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../store/auth';
import { errorMessage } from '../../lib/api';
import Seo from '../../components/Seo';

export default function Register() {
  const register = useAuth((s) => s.register);
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '' });
  const [error, setError] = useState('');

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try { await register(form); navigate('/'); } catch (err) { setError(errorMessage(err)); }
  };
  const field = (k, props) => <input className="input" required value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} {...props} />;

  return (
    <form onSubmit={onSubmit} className="card mx-auto max-w-sm space-y-4 p-6">
      <Seo title="Đăng ký" />
      <h1 className="text-xl font-semibold">Tạo tài khoản</h1>
      {field('fullName', { placeholder: 'Họ tên', autoComplete: 'name' })}
      {field('email', { type: 'email', placeholder: 'Email', autoComplete: 'email' })}
      {field('password', { type: 'password', placeholder: 'Mật khẩu (tối thiểu 8 ký tự)', minLength: 8, autoComplete: 'new-password' })}
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button className="btn-primary w-full">Đăng ký</button>
    </form>
  );
}
