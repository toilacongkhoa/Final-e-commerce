import { useRef, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { useOutletContext, useParams, useSearchParams } from 'react-router-dom';
import { readOrders } from '../../lib/demoOrders';
import { useAuth } from '../../store/auth';
import Button from '../../components/ui/Button';
import Seo from '../../components/Seo';
import Modal from '../../components/ui/Modal';
import { getProduct } from '../../services/product.service';
import { vnd } from '../../lib/format';
import { useCart } from '../../store/cart';
import OrderProgress from './OrderProgress';
import OrderSummary from './OrderSummary';

function BuyAgain({ items }) {
  const dialog = useRef(null);
  const [open, setOpen] = useState(false);
  const cart = useCart((state) => state.items);
  const { addExtras } = useOutletContext();
  const queries = useQueries({
    queries: items.map(({ slug }) => ({
      queryKey: ['reorder', slug], queryFn: () => getProduct(slug), enabled: open, staleTime: 0, retry: 1,
    })),
  });
  const loading = queries.some((query) => query.isFetching || query.isPending);
  const available = [];
  const quantities = {};
  let subtotal = 0;
  const lines = items.map((item, i) => {
    const query = queries[i];
    const product = query.isError ? null : query.data;
    const inCart = cart.find((line) => line.id === item.id)?.qty ?? 0;
    const qty = product ? Math.min(item.qty, Math.max(0, product.stock - inCart)) : 0;
    const cost = qty ? qty * (product.salePrice ?? product.price) : 0;
    if (qty && !loading) {
      available.push(product);
      quantities[product.id] = qty;
      subtotal += cost;
    }
    return (
      <div key={item.id} className="gl-line">
        <img src={item.image} alt="" />
        <span>{item.name}<small>{!product ? 'Chưa tải được sản phẩm' : !qty ? 'Không thể thêm' :
          qty < item.qty ? `Chỉ có thể thêm ${qty}/${item.qty}` : 'SL ' + qty}</small></span>
        {qty > 0 && <span>{vnd(cost)}</span>}
      </div>
    );
  });
  return <>
    <Button primary onClick={() => { setOpen(true); dialog.current.showModal(); }}>Mua lại</Button>
    <Modal dialogRef={dialog} className="gl-modal" aria-label="Mua lại" onClose={() => setOpen(false)}>
      <div className="gl-form">
        <h2>Mua lại</h2>
        <p className="gl-note">Giá và số lượng theo tồn kho hiện tại. Ưu đãi sẽ tính lại khi thanh toán.</p>
        {loading ? <p role="status">Đang kiểm tra sản phẩm…</p> : <div>{lines}</div>}
        {queries.some((query) => query.isError) &&
          <button className="store-text-link" onClick={() => queries.filter((query) => query.isError).forEach((query) => query.refetch())}>Tải lại sản phẩm bị lỗi</button>}
        <Button primary disabled={loading || !available.length} onClick={() => {
          dialog.current.close();
          addExtras(available, 'reorder', quantities);
        }}>{loading ? 'Đang kiểm tra…' : !available.length ? 'Không có sản phẩm để thêm' : 'Thêm vào giỏ · ' + vnd(subtotal)}</Button>
        <button onClick={() => dialog.current.close()}>Quay lại</button>
      </div>
    </Modal>
  </>;
}

export default function OrderDetail({ result }) {
  const { user, ready } = useAuth();
  const { code } = useParams();
  const [updated, setProgress] = useState(null);
  const [params] = useSearchParams();
  if (!ready) return <p className="store-status">Đang tải…</p>;
  const ref = code ?? params.get('ma');
  const order = updated && updated.ref === ref ? updated : readOrders(user).find((item) => item.ref === ref);
  if (!order) return (
    <section className="gl-empty">
      <h1 className="store-heading">Không tìm thấy đơn thử</h1>
      <Button to="/don-hang">Xem đơn hàng</Button>
    </section>
  );
  return (
    <section className="gl-flow gl-order">
      <Seo title={`Đơn thử ${order.ref}`} />
      <div className="gl-columns">
        <div className="gl-form">
          <p className="gl-label">{order.ref} · {new Date(order.date).toLocaleDateString('vi-VN')}</p>
          <h1 className="store-heading">{order.cancelled ? 'Đơn thử đã hủy' : !result ? 'Chi tiết đơn hàng' : order.method === 'VNPay' ? 'Thanh toán thử thành công' : 'Đã tạo đơn thử'}</h1>
          <p>{order.method === 'COD' ? 'Thanh toán khi nhận hàng' : 'VNPay · mô phỏng'} · Không thu tiền hay giao hàng.</p>
          <OrderProgress order={order} onChange={setProgress} />
          <div className="gl-row gl-order-links">
            <Button to="/don-hang">Đơn của tôi</Button>
            <Button onClick={() => window.print()}>In bản tóm tắt</Button>
          </div>
          {result ? <Button primary to="/san-pham">Tiếp tục mua sắm ↗</Button> : <BuyAgain items={order.items} />}
        </div>
        <OrderSummary order={order} />
      </div>
    </section>
  );
}
