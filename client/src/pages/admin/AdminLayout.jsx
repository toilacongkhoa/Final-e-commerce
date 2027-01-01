import { useEffect } from 'react';
import { NavLink, Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { confirmAction } from '../../store/feedback';
import { useAuth } from '../../store/auth';
import './Admin.css';

const menu = [
  ['', 'Tổng quan', 'M3 3h7v10H3zM14 3h7v6h-7zM3 17h7v4H3zM14 13h7v8h-7z'],
  ['san-pham', 'Sản phẩm', 'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10M7 5l9 5'],
  ['don-hang', 'Đơn hàng', 'M4 7h16l1 14H3zM8 9V6a4 4 0 1 1 8 0v3'],
  ['voucher', 'Voucher', 'M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4zM15 6v2m0 3v2m0 3v2'],
  ['kol', 'Đối tác KOL', 'M3 9h5l12-5v16L8 15H3zM8 9v6l2 6H6l-2-6'],
  ['nguoi-dung', 'Người dùng', 'M3 21v-2a6 5 0 0 1 12 0v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 4q6 3 0 7m1 4q4 1 3 6'],
  ['nhat-ky', 'Nhật ký bảo mật', 'M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6'],
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector('.admin-sidebar .is-active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [pathname]);

  return (
    <div className="gl-admin">
      <aside className="admin-sidebar">
        <Link to="/" className="admin-logo" aria-label="GlowLab, về cửa hàng">glowlab<span>.</span></Link>
        <nav aria-label="Quản trị">
          {menu.map(([slug, label, path]) => (
            <NavLink key={slug} to={slug ? '/admin/' + slug : '/admin'} end
              className={({ isActive }) => isActive ? 'is-active' : ''}>
              <svg viewBox="0 0 24 24" width="19" height="19" stroke="currentColor" fill="none"
                strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="admin-session">
          <Link to="/tai-khoan"><strong>{user.fullName}</strong>
            <small>{user.role === 'ADMIN' ? 'Quản trị viên' : 'Nhân viên'}</small>
          </Link>
          <button onClick={() => confirmAction('Đăng xuất?', 'Bạn sẽ rời trang quản trị.', 'Đăng xuất',
            async () => { await logout(); navigate('/', { replace: true }); })}>Đăng xuất</button>
        </div>
      </aside>
      <main className="admin-content">
        <div className="admin-context"><span>GlowLab / Quản trị</span><Link to="/">Xem cửa hàng ↗</Link></div>
        <Outlet />
      </main>
    </div>
  );
}
