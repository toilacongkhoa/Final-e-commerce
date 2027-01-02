import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../store/auth';
import { notify } from '../../store/feedback';
import { errorMessage } from '../../lib/api';
import Seo from '../../components/Seo';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';

export default function Auth({ signup = false }) {
  const { register, login } = useAuth();
  const { state } = useLocation();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [show, setShow] = useState(false);
  const title = signup ? 'Tạo tài khoản' : 'Đăng nhập';

  async function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      const user = signup ? await register(data) : await login(data.email, data.password);
      notify(signup ? 'Đã tạo tài khoản.' : 'Đăng nhập thành công.');
      const destination = user.role === 'CUSTOMER' ? '/tai-khoan' : '/admin';
      navigate(state?.checkout ? '/thanh-toan' : destination, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="gl-split gl-auth">
      <Seo title={title} />
      <div className="gl-visual"><img className="store-zoom"
        src={signup ? '/storefront/editorial/shoulder-linen.webp' : '/storefront/editorial/gel-macro.webp'} alt="" /></div>
      <div className="gl-pane">
        <form className="gl-form" onSubmit={submit}>
          <p className="gl-label">GlowLab · Tài khoản</p>
          <h1 className="store-heading">{title}</h1>
          {signup && <Field name="fullName" label="Họ và tên" minLength={2} maxLength={80} autoComplete="name" />}
          <Field label="Email" name="email" type="email" maxLength={120} autoComplete="email" />
          <div className="gl-password">
            <Field label="Mật khẩu" name="password" type={show ? 'text' : 'password'} maxLength={72}
              minLength={signup ? 8 : 1} autoComplete={signup ? 'new-password' : 'current-password'} />
            <button type="button" onClick={() => setShow(!show)} aria-pressed={show}>{show ? 'Ẩn' : 'Hiện'}</button>
          </div>
          {!signup && <Link className="store-text-link justify-self-end" to="/quen-mat-khau">Quên mật khẩu?</Link>}
          {signup && <small>Mật khẩu từ 8 đến 72 ký tự.</small>}
          {error && <p role="alert">{error}</p>}
          <Button primary disabled={busy} type="submit">{busy ? 'Đang xử lý…' : title}</Button>
          <p className="text-center">{signup ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'}{' '}
            <Link to={signup ? '/dang-nhap' : '/dang-ky'} state={state} className="store-text-link">
              {signup ? 'Đăng nhập' : 'Đăng ký'}
            </Link>
          </p>
        </form>
      </div>
    </section>
  );
}
