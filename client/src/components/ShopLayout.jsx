import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../store/auth';
import { cartCount, useCart } from '../store/cart';

const NAV = [
  ['/danh-muc/serum', 'Serum'],
  ['/danh-muc/kem-duong', 'Kem dưỡng'],
  ['/danh-muc/chong-nang', 'Chống nắng'],
  ['/danh-muc/sua-rua-mat', 'Sữa rửa mặt'],
  ['/skin-quiz', 'Skin Quiz'],
];

export default function ShopLayout() {
  const { user, logout } = useAuth();
  const count = useCart(cartCount);
  const navigate = useNavigate();
  const [q, setQ] = useState('');

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900">
      <header className="sticky top-0 z-20 border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
          <Link to="/" className="text-xl font-bold text-brand-700">GlowLab</Link>
          <form className="flex-1" onSubmit={(e) => { e.preventDefault(); navigate(`/san-pham?q=${encodeURIComponent(q)}`); }}>
            <input className="input" placeholder="Tìm sản phẩm, thành phần..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Tìm kiếm" />
          </form>
          <Link to="/gio-hang" className="relative text-sm font-medium">
            Giỏ hàng
            {count > 0 && <span className="ml-1 rounded-full bg-brand-700 px-2 py-0.5 text-xs text-white">{count}</span>}
          </Link>
          {user ? (
            <div className="flex items-center gap-3 text-sm">
              {user.role !== 'CUSTOMER' && <Link to="/admin" className="font-medium text-brand-700">Quản trị</Link>}
              <Link to="/tai-khoan">{user.fullName}</Link>
              <button className="text-gray-500 hover:text-gray-900" onClick={logout}>Đăng xuất</button>
            </div>
          ) : (
            <Link to="/dang-nhap" className="text-sm font-medium">Đăng nhập</Link>
          )}
        </div>
        <nav className="mx-auto flex max-w-6xl gap-5 overflow-x-auto px-4 pb-2 text-sm">
          {NAV.map(([to, label]) => (
            <NavLink key={to} to={to} className={({ isActive }) => `whitespace-nowrap ${isActive ? 'font-semibold text-brand-700' : 'text-gray-600 hover:text-gray-900'}`}>{label}</NavLink>
          ))}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <Outlet />
      </main>
      <footer className="border-t border-gray-200 bg-white py-6 text-center text-sm text-gray-500">
        © 2026 GlowLab. Đồ án môn Thương mại điện tử.
      </footer>
    </div>
  );
}
