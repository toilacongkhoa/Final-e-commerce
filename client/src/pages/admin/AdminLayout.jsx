import { NavLink, Outlet, Link } from 'react-router-dom';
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
    <div className="flex min-h-screen bg-gray-50 text-gray-900">
      <aside className="w-56 shrink-0 border-r border-gray-200 bg-white p-4">
        <Link to="/" className="mb-6 block text-lg font-bold text-brand-700">GlowLab Admin</Link>
        <nav className="space-y-1 text-sm">
          {MENU.map(([to, label, end]) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `block rounded-lg px-3 py-2 ${isActive ? 'bg-brand-50 font-medium text-brand-700' : 'hover:bg-gray-100'}`}>{label}</NavLink>
          ))}
        </nav>
        <p className="mt-6 text-xs text-gray-500">{user?.fullName} ({user?.role})</p>
      </aside>
      <main className="flex-1 overflow-x-auto p-6"><Outlet /></main>
    </div>
  );
}
