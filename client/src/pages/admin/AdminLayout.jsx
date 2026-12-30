import { NavLink, Outlet, Link } from 'react-router-dom';
import './Admin.css';
import { useAuth } from '../../store/auth';

const MENU = [
  ['/admin', 'Dashboard', true],
  ['/admin/san-pham', 'Sản phẩm'],
  ['/admin/don-hang', 'Đơn hàng'],
  ['/admin/voucher', 'Voucher'],
  ['/admin/kol', 'KOL'],
  ['/admin/nguoi-dung', 'Người dùng'],
  ['/admin/nhat-ky', 'Nhật ký bảo mật'],
];

export default function AdminLayout() {
  const user = useAuth((s) => s.user);
  return (
    <div className="gl-admin">
      <aside className="admin-sidebar">
        <Link to="/" className="admin-logo">glowlab. <small>Admin</small></Link>
        <nav aria-label="Quản trị">
          {MENU.map(([to, label, end]) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => isActive ? 'is-active' : ''}>{label}</NavLink>
          ))}
        </nav>
        <p className="mt-6 text-xs text-gray-500">{user?.fullName} ({user?.role})</p>
      </aside>
      <main className="admin-content"><Outlet /></main>
    </div>
  );
}
