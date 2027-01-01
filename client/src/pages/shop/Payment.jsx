import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import useCompleteOrder from '../../hooks/useCompleteOrder';
import { useCart } from '../../store/cart';
import { vnd } from '../../lib/format';
import Button from '../../components/ui/Button';
import Seo from '../../components/Seo';
import OrderSummary from './OrderSummary';
import './Payment.css';

export default function Payment() {
  const { drafts } = useOutletContext();
  const order = drafts.payment;
  const { items, giftBag } = useCart();
  const finish = useCompleteOrder();
  const [result, setResult] = useState(null);
  if (!order || order.items !== items || order.giftBag !== giftBag) {
    return <section className="gl-empty">
      <h1 className="store-heading">Cần xem lại đơn hàng</h1>
      <p>Phiên thanh toán đã hết hoặc giỏ hàng đã thay đổi.</p>
      <Button to="/thanh-toan" primary>Quay lại thanh toán</Button>
    </section>;
  }
  return (
    <section className="gl-flow gl-columns payment-page">
      <Seo title="VNPay · Thanh toán thử" />
      <div className="gl-form">
        <p className="gl-label">GlowLab / Thanh toán thử</p>
        <h1 className="store-heading">{!result ? 'VNPay' : result === 'failed' ? 'Thanh toán thất bại' : 'Đã hủy thanh toán'}</h1>
        <div className="payment-amount"><span>Số tiền mô phỏng</span><strong>{vnd(order.total)}</strong></div>
        {result ? <>
          <p role="status">Chưa tạo đơn hoặc thu tiền. Sản phẩm vẫn còn trong giỏ hàng.</p>
          <Button primary onClick={() => setResult(null)}>Thử lại</Button>
          <Button to="/thanh-toan" replace>Đổi phương thức thanh toán</Button>
        </> : <>
          <p>Chọn kết quả để thử luồng VNPay. Không cần nhập thông tin ngân hàng và không phát sinh giao dịch.</p>
          <Button primary onClick={() => finish(order)}>Mô phỏng thành công</Button>
          <Button onClick={() => setResult('failed')}>Mô phỏng thất bại</Button>
          <button className="store-text-link" onClick={() => setResult('cancelled')}>Hủy thanh toán</button>
        </>}
      </div>
      <OrderSummary order={order} />
    </section>
  );
}
