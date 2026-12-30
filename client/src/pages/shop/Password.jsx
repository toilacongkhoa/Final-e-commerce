import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../../store/auth';
import Seo from '../../components/Seo';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';

function PasswordInput({ name, label }) {
  const [show, setShow] = useState(false);
  return <div className="gl-password">
    <Field label={label} name={name} type={show ? 'text' : 'password'} minLength={8} maxLength={72}
      autoComplete="off" spellCheck={false} />
    <button type="button" aria-pressed={show} onClick={() => setShow(!show)}>{show ? 'Ẩn' : 'Hiện'}</button>
  </div>;
}

export default function Password({ change = false }) {
  const { ready, user } = useAuth();
  const [step, setStep] = useState(change ? 'edit' : 'email');
  const [error, setError] = useState('');
  if (change && !ready) return <p className="store-status">Đang tải…</p>;
  if (change && !user) return <Navigate to="/dang-nhap" replace />;
  const title = change ? 'Đổi mật khẩu' : 'Quên mật khẩu';
  const back = change ? '/tai-khoan' : '/dang-nhap';

  function proceed(event) {
    event.preventDefault();
    if (step === 'email') return setStep('link');
    const fields = event.currentTarget.elements;
    if (fields.next.value !== fields.repeat.value) return setError('Hai mật khẩu mới chưa khớp.');
    if (change && fields.current.value === fields.next.value) return setError('Mật khẩu mới cần khác mật khẩu hiện tại.');
    event.currentTarget.reset();
    setStep('done');
  }

  return (
    <section className="gl-split gl-auth">
      <Seo title={title} />
      <div className="gl-visual"><img src="/storefront/edit-toner.webp" alt="" /></div>
      <div className="gl-pane">
        <form className="gl-form" key={step} onSubmit={proceed} autoComplete="off">
          <p className="gl-label">GlowLab · Bản thử</p>
          <h1 className="store-heading">{step === 'edit' && !change ? 'Đặt lại mật khẩu' : title}</h1>
          {step === 'email' && <>
            <p>Nhập email mẫu để xem quy trình khôi phục. Hệ thống không gửi email thật.</p>
            <Field name="email" type="email" label="Email" maxLength={120} placeholder="ban@example.com" />
            <Button primary type="submit">Tạo liên kết thử</Button>
          </>}
          {step === 'link' && <>
            <p role="status">Liên kết thử đã sẵn sàng. Trong bản mô phỏng, bạn có thể mở ngay tại đây.</p>
            <Button primary onClick={() => setStep('edit')}>Mở liên kết đặt lại</Button>
            <button type="button" onClick={() => setStep('email')}>Nhập lại email</button>
          </>}
          {step === 'edit' && <>
            <p className="gl-note">Chỉ dùng mật khẩu mẫu từ 8 đến 72 ký tự. Trang này không xác thực hay thay đổi mật khẩu thật.</p>
            {change && <PasswordInput name="current" label="Mật khẩu hiện tại (mẫu)" />}
            <PasswordInput name="next" label="Mật khẩu mới" />
            <PasswordInput name="repeat" label="Nhập lại mật khẩu mới" />
            {error && <p role="alert">{error}</p>}
            <Button primary type="submit">Xác nhận thử</Button>
          </>}
          {step === 'done' && <p role="status">Đã hoàn tất mô phỏng. Mật khẩu đăng nhập của bạn vẫn giữ nguyên.</p>}
          <Link className="store-text-link" to={back}>{change ? 'Quay lại hồ sơ' : 'Quay lại đăng nhập'}</Link>
        </form>
      </div>
    </section>
  );
}
