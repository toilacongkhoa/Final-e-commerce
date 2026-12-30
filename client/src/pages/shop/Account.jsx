import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../store/auth';
import { readOrders } from '../../lib/demoOrders';
import { SKIN_LABEL, vnd } from '../../lib/format';
import Button from '../../components/ui/Button';
import Seo from '../../components/Seo';

export function OrderList({ orders }) {
  return (
    <section className="gl-box">
      <h2>Đơn hàng của tôi</h2>
      <p className="gl-note">Đơn thử được lưu trong tab này.</p>
      {orders.map((order) => (
        <Link key={order.ref} className="gl-line" to={'/don-hang/' + order.ref}>
          <img src={order.items[0].image} alt="" />
          <span><strong>{order.ref}</strong><small>{new Date(order.date).toLocaleDateString('vi-VN')} · {order.method}</small></span>
          <span>{vnd(order.total)} ↗</span>
        </Link>
      ))}
      {!orders.length && <div className="gl-empty"><p>Bạn chưa có đơn hàng nào.</p><Button to="/san-pham">Xem sản phẩm ↗</Button></div>}
    </section>
  );
}

export default function Account({ historyOnly }) {
  const { user, ready, logout } = useAuth();
  const navigate = useNavigate();
  if (!ready) return <p className="store-status">Đang tải…</p>;
  if (!user && !historyOnly) return <Navigate to="/dang-nhap" replace />;
  return (
    <div className="gl-flow">
      <Seo title={historyOnly ? 'Đơn hàng' : 'Tài khoản'} />
      <div className="gl-columns">
        <div className="gl-profile">
          <img src="/storefront/routine.webp" alt="" />
          <div className="gl-form">
            <h1 className="store-heading">{user?.fullName ?? 'Khách ghé thăm'}</h1>
            {user && <p>{user.email}</p>}
            <Link className="gl-row" to="/skin-quiz">Loại da <strong>{SKIN_LABEL[user?.skinType] ?? 'Làm Skin Quiz'} ↗</strong></Link>
            {user && user.role !== 'CUSTOMER' && <Button to="/admin">Quản trị</Button>}
            {user ? <button type="button" className="store-text-link" onClick={async () => { await logout(); navigate('/'); }}>Đăng xuất</button>
              : <Button to="/dang-nhap">Đăng nhập</Button>}
          </div>
        </div>
        <OrderList orders={readOrders(user)} />
      </div>
    </div>
  );
}
