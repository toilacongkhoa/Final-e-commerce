import { useParams, useSearchParams } from 'react-router-dom';
import { readOrders } from '../../lib/demoOrders';
import { useAuth } from '../../store/auth';
import Button from '../../components/ui/Button';
import Seo from '../../components/Seo';
import OrderSummary from './OrderSummary';

export default function OrderDetail({ result }) {
  const { user, ready } = useAuth();
  const { code } = useParams();
  const [params] = useSearchParams();
  if (!ready) return <p className="store-status">Đang tải…</p>;
  const order = readOrders(user).find((item) => item.ref === (code ?? params.get('ma')));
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
          <h1 className="store-heading">{result ? 'Đã tạo đơn thử' : 'Chi tiết đơn hàng'}</h1>
          <p>{order.method === 'COD' ? 'Thanh toán khi nhận hàng' : 'VNPay · mô phỏng'} · Không thu tiền hay giao hàng.</p>
          <div className="gl-row gl-order-links">
            <Button to="/don-hang">Đơn của tôi</Button>
            <Button onClick={() => window.print()}>In bản tóm tắt</Button>
          </div>
          <Button primary to="/san-pham">Tiếp tục mua sắm ↗</Button>
        </div>
        <OrderSummary order={order} />
      </div>
    </section>
  );
}
