import { Link } from 'react-router-dom';
import { vnd } from '../../lib/format';
import { giftLabel } from '../../components/cart/GiftBag';

export default function OrderSummary({ order, children, editable }) {
  return (
    <section className="gl-box gl-summary">
      <div className="gl-row">
        <h2>Đơn hàng của bạn</h2>
        {editable && <Link className="store-text-link" to="/gio-hang">Chỉnh sửa</Link>}
      </div>
      {order.items.map((item) => (
        <Link to={'/san-pham/' + item.slug} className="gl-line" key={item.id}>
          <img src={item.image} alt="" />
          <span><strong>{item.name}</strong><small>{item.brand} · SL {item.qty}</small></span>
          <span>{vnd(item.price * item.qty)}</span>
        </Link>
      ))}
      {order.giftBag && <p className="gl-row">{giftLabel(order.giftBag)}<span>Miễn phí</span></p>}
      {children}
      <dl aria-live="polite">
        <div className="gl-row"><dt>Tạm tính</dt><dd>{vnd(order.subtotal)}</dd></div>
        {!!order.discount && <div className="gl-row"><dt>Ưu đãi · {order.code}</dt><dd>−{vnd(order.discount)}</dd></div>}
        <div className="gl-row"><dt>Vận chuyển</dt><dd>{order.shipping ? vnd(order.shipping) : 'Miễn phí'}</dd></div>
        <div className="gl-row gl-total"><dt>Tổng cộng</dt><dd>{vnd(order.total)}</dd></div>
      </dl>
    </section>
  );
}
