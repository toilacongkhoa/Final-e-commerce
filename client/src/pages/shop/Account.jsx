import { useQuery } from '@tanstack/react-query';
import { listOrders } from '../../services/order.service';
import { useLayoutEffect, useRef, useState } from 'react';
import { Link, Navigate, NavLink, useNavigate } from 'react-router-dom';
import { confirmAction, notify } from '../../store/feedback';
import { useAuth } from '../../store/auth';
import { orderStatus, readOrders } from '../../lib/demoOrders';
import { normalize, SKIN_LABEL, vnd } from '../../lib/format';
import useShopDraft from '../../hooks/useShopDraft';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Seo from '../../components/Seo';
import ShippingFields from './ShippingFields';
import './Account.css';

function Delivery({ user }) {
  const [shipping, setShipping] = useShopDraft('shipping', {});
  const [editing, setEditing] = useState(false);
  const dialog = useRef(null);
  const address = [shipping.address, shipping.ward, shipping.city].filter(Boolean).join(', ');
  useLayoutEffect(() => {
    if (editing) dialog.current.showModal();
  }, [editing]);

  function save(event) {
    event.preventDefault();
    setShipping(Object.fromEntries(new FormData(event.currentTarget)));
    dialog.current.close();
    notify('Đã cập nhật thông tin giao hàng cho lần thanh toán tới.');
  }
  return (
    <section className="account-panel account-delivery">
      <div className="gl-row">
        <h2>Thông tin giao hàng</h2>
        <button className="store-text-link" onClick={() => setEditing(true)}>{address ? 'Chỉnh sửa' : 'Thêm địa chỉ'}</button>
      </div>
      {address && <div className="account-address" role="status">
        <strong>{shipping.name || user.fullName}</strong> {shipping.phone}
        <p>{address}</p><p>{shipping.email || user.email}</p>
        <button className="store-text-link" onClick={() => confirmAction('Xóa bản nháp?', 'Thông tin giao hàng đã nhập sẽ được xóa.', 'Xóa', () => {
          setShipping({});
          notify('Đã xóa bản nháp.');
        })}>Xóa bản nháp</button>
      </div>}
      <p className="gl-note">Dùng cho lần thanh toán tiếp theo. Bản nháp sẽ mất khi tải lại trang, đăng xuất hoặc đặt đơn xong.</p>
      <Modal dialogRef={dialog} className="gl-modal account-modal" aria-label="Thông tin giao hàng"
        onClose={() => setEditing(false)}>
        {editing && <form className="gl-form" onSubmit={save}>
          <div className="gl-row"><h2>Thông tin giao hàng</h2>
            <button type="button" className="store-circle" aria-label="Đóng" onClick={() => dialog.current.close()}>×</button>
          </div>
          <ShippingFields shipping={shipping} user={user} />
          <Button primary type="submit">Dùng khi thanh toán</Button>
        </form>}
      </Modal>
    </section>
  );
}

function AccountProfile({ user }) {
  return (
    <div className="account-profile">
      <section className="account-identity">
        <img src="/storefront/editorial/balm-macro.webp" alt="" />
        <div>
          <p className="gl-label">Hồ sơ của tôi</p>
          <h2>{user.fullName}</h2>
          <p>{user.email}</p>
          <div className="account-shortcuts">
            <Link className="store-text-link" to="/yeu-thich">Yêu thích ↗</Link>
            <Link className="store-text-link" to="/doi-mat-khau">Đổi mật khẩu ↗</Link>
          </div>
          {user.role !== 'CUSTOMER' && <Link className="store-text-link" to="/admin">Quản trị ↗</Link>}
        </div>
      </section>
      <div className="account-stack">
        <section className="account-panel account-skin">
          <div className="gl-row">
            <h2>{SKIN_LABEL[user.skinType] || 'Tìm hiểu làn da'}</h2>
            <Link className="store-text-link" to="/skin-quiz">Skin Quiz ↗</Link>
          </div>
          {user.skinType
            ? <Button to={'/san-pham?skin=' + user.skinType}>Xem sản phẩm phù hợp ↗</Button>
            : <p className="gl-note">Trả lời 8 câu hỏi để nhận gợi ý chăm sóc da buổi sáng và buổi tối.</p>}
        </section>
        <Delivery user={user} />
      </div>
    </div>
  );
}

function OrderList({ user, historyOnly }) {
  const query = useQuery({ queryKey: ['orders', user?.id], queryFn: listOrders, enabled: !!user, staleTime: 0 });
  const orders = [...(query.data ?? []), ...readOrders(user)].sort((a, b) => b.date - a.date);
  const [search, setSearch] = useShopDraft('orderSearch', '');
  const [method, setMethod] = useShopDraft('orderMethod', '');
  if (user && query.isPending) return <p role="status">Đang tải đơn hàng…</p>;
  if (query.isError) return <p role="alert">Chưa tải được đơn hàng. <button className="store-text-link" onClick={() => query.refetch()}>Thử lại</button></p>;
  const term = normalize(search.trim());
  const matches = historyOnly ? orders.filter((order) => (!method || order.method === method)
    && [order.ref, ...order.items.map((item) => item.name)].some((value) => normalize(value).includes(term)))
    : orders.slice(0, 3);
  return (
    <section className="account-orders">
      {!historyOnly && <div className="gl-row">
        <h2>Đơn gần đây</h2>
        <Link to="/don-hang" className="store-text-link">Xem tất cả ({orders.length}) ↗</Link>
      </div>}
      {historyOnly && orders.length > 0 && <div className="account-search">
        <input className="store-field" type="search" aria-label="Tìm đơn hàng" placeholder="Mã đơn hoặc tên sản phẩm"
          value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="store-field" aria-label="Phương thức thanh toán" value={method} onChange={(e) => setMethod(e.target.value)}>
          <option value="">Mọi phương thức</option>
          <option>COD</option><option>VNPay</option>
        </select>
      </div>}
      <p className="gl-note" role="status">{historyOnly && orders.length > 0 && matches.length + ' kết quả · '}{user ? 'Đơn hàng được lưu trong tài khoản.' : 'Đăng nhập để xem đơn hàng.'}</p>
      {matches.map((order) => {
        const first = order.items[0];
        const count = order.items.reduce((sum, item) => sum + item.qty, 0);
        return (
          <Link key={order.ref} className="gl-line account-line" to={'/don-hang/' + order.ref}>
            <img src={first.image} alt="" />
            <span><small>{order.ref} · {new Date(order.date).toLocaleDateString('vi-VN')}</small>
              <strong>{first.name}{order.items.length > 1 ? ' và ' + (order.items.length - 1) + ' món khác' : ''}</strong>
              <small>{count} sản phẩm · {order.method}{!order.persisted && ' (mô phỏng)'} · {orderStatus(order)}</small>
            </span>
            <span>{vnd(order.total)} ↗</span>
          </Link>
        );
      })}
      {!orders.length ? <div className="account-empty">
        <p>Bạn chưa có đơn hàng nào.</p>
        <Button to="/san-pham">Khám phá sản phẩm ↗</Button>
      </div> : !matches.length && <div className="account-empty">
        <p>Không tìm thấy đơn phù hợp.</p>
        <button className="store-text-link" onClick={() => { setSearch(''); setMethod(''); }}>Xóa bộ lọc</button>
      </div>}
    </section>
  );
}

export default function Account({ historyOnly = false }) {
  const { user, ready, logout } = useAuth();
  const navigate = useNavigate();
  if (!ready) return <p className="store-status">Đang tải…</p>;
  if (!user && !historyOnly) return <Navigate to="/dang-nhap" replace />;
  const title = historyOnly ? 'Đơn hàng của tôi' : 'Tài khoản của tôi';
  return (
    <div className="gl-flow account-page">
      <Seo title={title} />
      <h1 className="store-heading">{title}</h1>
      <div className="gl-row account-nav">
        {user ? <>
          <nav aria-label="Tài khoản khách hàng">
            <NavLink to="/tai-khoan">Hồ sơ</NavLink>
            <NavLink to="/don-hang">Đơn hàng</NavLink>
          </nav>
          <button onClick={() => confirmAction('Đăng xuất?', 'Bản nháp giao hàng và nội dung tư vấn sẽ được xóa.', 'Đăng xuất',
            async () => { await logout(); navigate('/', { replace: true }); })}>Đăng xuất</button>
        </> : <>
          <span>Khách ghé thăm</span>
          <Link className="store-text-link" to="/dang-nhap">Đăng nhập ↗</Link>
        </>}
      </div>
      {!historyOnly && <AccountProfile user={user} />}
      <OrderList user={user} historyOnly={historyOnly} />
    </div>
  );
}
