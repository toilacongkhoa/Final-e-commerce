import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import useCompleteOrder from '../../hooks/useCompleteOrder';
import useShopDraft from '../../hooks/useShopDraft';
import { cartTotal, useCart } from '../../store/cart';
import { notify } from '../../store/feedback';
import { useAuth } from '../../store/auth';
import { getUtm, track } from '../../lib/tracker';
import { campaigns, coupons, demoTotals } from '../../lib/demoOrders';
import { vnd } from '../../lib/format';
import Seo from '../../components/Seo';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import ShippingFields from './ShippingFields';
import OrderSummary from './OrderSummary';

function Voucher({ subtotal, code, onApply, voucher }) {
  const [draft, setDraft] = useState(() => {
    const campaign = getUtm().utmCampaign;
    return voucher || campaigns.find(([slug]) => slug === campaign)?.[2] || '';
  });
  const [error, setError] = useState('');
  function apply(e) {
    e.preventDefault();
    const value = draft.trim().toUpperCase();
    if (!coupons.includes(value)) return setError('Mã không hợp lệ. Thử LINH10.');
    if (subtotal < 300000) return setError('Mã áp dụng từ 300.000 ₫.');
    onApply(value);
    notify('Đã áp dụng mã ' + value + '.');
    setError('');
    track('apply_voucher', { code: value, demo: true });
  }
  return (
    <div className="gl-voucher">
      {code ? (
        <p className="gl-row">{code} · Giảm 10% <button type="button" className="store-text-link" onClick={() => { onApply(''); notify('Đã gỡ mã ưu đãi.'); }}>Gỡ mã</button></p>
      ) : (
        <form onSubmit={apply}>
          <div className="gl-row">
            <input className="store-field" aria-label="Mã ưu đãi" placeholder="Mã ưu đãi" maxLength="32" required
              value={draft} onChange={(e) => { setError(''); setDraft(e.target.value); if (voucher) onApply(''); }} />
            <Button type="submit">Áp dụng</Button>
          </div>
          {error ? <small role="alert">{error}</small> : voucher ?
            <small role="status">Đơn dưới 300.000 ₫ nên mã {voucher} tạm thời chưa được áp dụng.</small> :
            <small>Dùng LINH10 để giảm 10% cho đơn từ 300.000 ₫, tối đa 100.000 ₫.</small>}
        </form>
      )}
    </div>
  );
}

export default function Checkout() {
  const finish = useCompleteOrder();
  const { items, giftBag } = useCart();
  const subtotal = useCart(cartTotal);
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const confirm = useRef(null);
  const [recipient, setRecipient] = useState(null);
  const { drafts } = useOutletContext();
  const [shipping, setShipping] = useShopDraft('shipping', {});
  const [voucher, setVoucher] = useShopDraft('voucher', '');
  const [method, setMethod] = useShopDraft('method', 'COD');
  const order = { items, giftBag, method, ...demoTotals(subtotal, voucher) };

  useEffect(() => { delete drafts.payment; }, [drafts]);

  useEffect(() => {
    if (subtotal) track('begin_checkout', { cart_value: subtotal, demo: true });
  }, [subtotal]);

  function review(event) {
    event.preventDefault();
    setRecipient(Object.fromEntries(new FormData(event.currentTarget)));
    confirm.current.showModal();
  }

  function complete() {
    confirm.current.close();
    if (method === 'VNPay') {
      drafts.payment = order;
      navigate('/thanh-toan/vnpay');
    } else finish(order);
  }

  if (!ready) return <p className="store-status">Đang tải…</p>;
  if (!items.length) return (
    <div className="gl-empty"><Seo title="Thanh toán" /><h1 className="store-heading">Giỏ hàng đang trống</h1>
      <Button to="/san-pham">Khám phá sản phẩm ↗</Button>
      <Link to="/don-hang" className="store-text-link">Xem đơn hàng</Link>
    </div>
  );

  return (
    <div className="gl-flow gl-checkout">
      <Seo title="Thanh toán" />
      <div className="gl-row gl-title"><h1 className="store-heading">Thanh toán</h1>
        <Link className="store-text-link" to="/gio-hang">← Giỏ hàng</Link></div>
      <div className="gl-columns">
        <form id="shipping" className="gl-form" onSubmit={review}
          onChange={(event) => setShipping(Object.fromEntries(new FormData(event.currentTarget)))}>
          <div className="gl-row"><h2>Liên hệ</h2>
            {!user && <Link className="store-text-link" state={{ checkout: true }} to="/dang-nhap">Đăng nhập</Link>}
          </div>
          <p className="gl-note">Đặt thử với thông tin mẫu. GlowLab không gửi đơn hoặc thu tiền.</p>
          <ShippingFields shipping={shipping} user={user} />
          <h2>Phương thức thanh toán</h2>
          <div className="gl-payments">
            {['COD', 'VNPay'].map((id) => (
              <label key={id}>
                <input name="payment" value={id} type="radio" checked={method === id} onChange={() => setMethod(id)} />
                {id === 'COD' ? 'Thanh toán khi nhận hàng' : 'Trực tuyến · Mô phỏng'}
                <strong>{id}</strong>
              </label>
            ))}
          </div>
        </form>
        <div className="gl-review">
          <OrderSummary order={order} editable>
            <Voucher subtotal={subtotal} code={order.code} voucher={voucher} onApply={setVoucher} />
          </OrderSummary>
          <Button primary type="submit" form="shipping">Xem lại đơn · {vnd(order.total)}</Button>
        </div>
      </div>
      <Modal dialogRef={confirm} className="gl-modal" aria-label="Xác nhận đơn thử" onClose={() => setRecipient(null)}>
        <div className="gl-form">
          <h2>{method === 'COD' ? 'Xác nhận đơn thử' : 'Mô phỏng VNPay'}</h2>
          {recipient && <div className="gl-recipient">
            <strong>{recipient.name} · {recipient.phone}</strong>
            <p>{recipient.email}</p>
            <p>{[recipient.address, recipient.ward, recipient.city].join(', ')}</p>
            <p>{items.reduce((sum, item) => sum + item.qty, 0)} sản phẩm · {method}</p>
          </div>}
          <p>{method === 'VNPay' ? 'Bạn sẽ chọn kết quả thanh toán ở bước tiếp theo. Không có giao dịch thật.' : 'Đơn thử được lưu trong tab này và giỏ hàng sẽ được làm trống. Không thu tiền hay giao hàng.'}</p>
          <Button primary onClick={complete}>{method === 'VNPay' ? 'Tiếp tục với VNPay' : 'Xác nhận thử'} · {vnd(order.total)}</Button>
          <button type="button" onClick={() => confirm.current.close()}>Quay lại</button>
        </div>
      </Modal>
    </div>
  );
}
