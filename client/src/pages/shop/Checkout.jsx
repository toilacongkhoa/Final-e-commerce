import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, errorMessage } from '../../lib/api';
import { cartLines } from '../../services/order.service';
import useCompleteOrder from '../../hooks/useCompleteOrder';
import useShopDraft from '../../hooks/useShopDraft';
import { cartTotal, useCart } from '../../store/cart';
import { notify } from '../../store/feedback';
import { useAuth } from '../../store/auth';
import { getUtm, getSessionId, track } from '../../lib/tracker';
import { campaigns, freeShipping } from '../../lib/demoOrders';
import { vnd } from '../../lib/format';
import Seo from '../../components/Seo';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import ShippingFields from './ShippingFields';
import OrderSummary from './OrderSummary';

function Voucher({ voucher, onApply, discount, loading }) {
  const [draft, setDraft] = useState(() => {
    const campaign = getUtm().utmCampaign;
    return voucher || campaigns.find(([slug]) => slug === campaign)?.[2] || '';
  });
  return (
    <div className="gl-voucher">
      {voucher ? (
        <p className="gl-row">{voucher} {discount > 0 && '· Giảm ' + vnd(discount)}
          <button type="button" className="store-text-link" onClick={() => onApply('')}>Gỡ mã</button></p>
      ) : (
        <form onSubmit={e => { e.preventDefault(); onApply(draft.trim().toUpperCase()); }}>
          <div className="gl-row">
            <input className="store-field" aria-label="Mã ưu đãi" placeholder="Mã ưu đãi" maxLength="60" required
              value={draft} onChange={e => setDraft(e.target.value)} />
            <Button type="submit" disabled={loading || !draft.trim()}>Áp dụng</Button>
          </div>
          <small>Nhập mã để kiểm tra điều kiện và số tiền được giảm.</small>
        </form>
      )}
    </div>
  );
}

export default function Checkout() {
  const finish = useCompleteOrder();
  const { items, giftBag, syncing, syncError, revision, owner } = useCart();
  const subtotal = useCart(cartTotal);
  const { user, ready } = useAuth();
  const confirm = useRef(null);
  const [recipient, setRecipient] = useState(null);
  const gateway = useQuery({
    queryKey: ['vnpay-status', user?.id],
    queryFn: async () => (await api.get('/payments/vnpay/status')).data,
    enabled: ready && !!items.length,
  });
  const canPayOnline = gateway.data?.enabled === true;
  const pendingApproval = gateway.data?.status === 'pending_approval';
  const [shipping, setShipping] = useShopDraft('shipping', {});
  const [voucher, setVoucher] = useShopDraft('voucher', '');
  const [method, setMethod] = useShopDraft('method', 'COD');
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const attempt = useRef('');
  const started = useRef(false);
  const lines = cartLines(items);
  const quote = useQuery({
    queryKey: ['quote', lines, voucher],
    queryFn: async ({ signal }) => (await api.post('/vouchers/validate', { items: lines, code: voucher }, { signal })).data,
    enabled: ready && !!items.length && !syncing, retry: false, staleTime: 0, refetchOnWindowFocus: false,
  });
  const shippingFee = subtotal >= freeShipping ? 0 : 30000;
  const order = { items, giftBag, method, subtotal, total: subtotal + shippingFee, shipping: shippingFee, ...quote.data };
  const priced = items.map(item => ({ ...item, price: quote.data?.prices.find(p => p.id === item.id)?.price ?? item.price }));
  const blocked = busy || syncing || !!syncError || !quote.data || quote.isFetching || quote.isError ||
    !revision || owner !== user?.id || (method === 'VNPAY' && !canPayOnline);

  useEffect(() => {
    if (ready && subtotal && !started.current) {
      track('begin_checkout', { cart_value: subtotal });
      started.current = true;
    }
  }, [ready, subtotal]);
  useEffect(() => {
    if (!attempt.current || attempt.current !== voucher || quote.isFetching || (!quote.data && !quote.isError)) return;
    track('apply_voucher', { code: voucher, success: !quote.isError });
    if (!quote.isError) notify('Đã áp dụng mã ' + voucher + '.');
    attempt.current = '';
  }, [voucher, quote.data, quote.isFetching, quote.isError]);

  function review(event) {
    event.preventDefault();
    if (blocked) return;
    setFailure('');
    setRecipient(Object.fromEntries(new FormData(event.currentTarget)));
    confirm.current.showModal();
  }

  async function complete() {
    if (blocked) return;
    setBusy(true);
    setFailure('');
    try {
      const { data } = await api.post(method === 'VNPAY' ? '/payments/vnpay/create' : '/orders', {
        method, revision, code: voucher, recipient, sessionId: getSessionId(), ...getUtm(),
        expected: { total: order.total, discount: order.discount, prices: order.prices },
      });
      confirm.current?.close();
      finish(data);
    } catch (err) {
      confirm.current?.close();
      setFailure(errorMessage(err));
      if (method === 'VNPAY') gateway.refetch();
      quote.refetch();
    } finally {
      setBusy(false);
    }
  }

  if (!ready || (syncing && !items.length)) return <p className="store-status">Đang tải…</p>;
  if (!items.length && syncError) return (
    <div className="gl-empty"><p role="alert">{syncError}</p>
      <Button onClick={() => window.location.reload()}>Tải lại giỏ</Button></div>
  );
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
          <p className="gl-note">Dùng thông tin mẫu cho đồ án. Đơn hàng và địa chỉ nhận hàng được lưu vào tài khoản. Không giao hàng hay thu tiền thật.</p>
          <ShippingFields shipping={shipping} user={user} />
          <h2>Phương thức thanh toán</h2>
          <div className="gl-payments">
            {['COD', 'VNPAY'].map((id) => (
              <label key={id}>
                <input name="payment" value={id} type="radio" disabled={id === 'VNPAY' && !canPayOnline} checked={method === id} onChange={() => setMethod(id)} />
                {id === 'COD' ? 'Thanh toán khi nhận hàng' : canPayOnline ? 'Trực tuyến · Sandbox' : pendingApproval ? 'Chờ duyệt website' : gateway.isPending ? 'Đang kiểm tra VNPay…' : 'Sandbox chưa sẵn sàng'}
                <strong>{id === 'COD' ? id : 'VNPay'}</strong>
              </label>
            ))}
          </div>
          {!canPayOnline && !gateway.isPending && <p className="gl-note" role="status">
            {pendingApproval ? 'VNPAY Sandbox đang chờ duyệt website (mã 71).' : 'VNPAY Sandbox chưa khả dụng.'}
            {' '}Bạn có thể chọn COD.{' '}
            {user && <button className="store-text-link" type="button" disabled={gateway.isFetching}
              onClick={() => gateway.refetch()}>{gateway.isFetching ? 'Đang kiểm tra…' : 'Kiểm tra lại'}</button>}
          </p>}
        </form>
        <div className="gl-review">
          <OrderSummary order={{ ...order, items: priced }} editable>
            <Voucher voucher={voucher} discount={order.discount} loading={quote.isFetching}
              onApply={value => { setFailure(''); attempt.current = value; setVoucher(value); }} />
          </OrderSummary>
          {quote.data && priced.some((line, i) => line.price !== items[i].price) &&
            <p role="status">Giá đã cập nhật theo cửa hàng. Vui lòng kiểm tra trước khi xác nhận.</p>}
          {syncError ? <p role="alert">{syncError} <button className="store-text-link" onClick={() => location.reload()}>Tải lại giỏ</button></p>
            : quote.isError ? <p role="alert">{errorMessage(quote.error)} <button className="store-text-link" onClick={() => quote.refetch()}>Thử lại</button></p>
            : failure && <p role="alert">{failure}</p>}
          {!user ?
            <Button primary to="/dang-nhap" state={{ checkout: true }}>Đăng nhập để đặt hàng</Button> :
            <Button primary type="submit" form="shipping" disabled={blocked}>
              {syncing || quote.isFetching ? 'Đang kiểm tra…' : 'Xem lại đơn · ' + vnd(order.total)}
            </Button>}
        </div>
      </div>
      <Modal dialogRef={confirm} className="gl-modal" aria-label="Xác nhận đơn hàng" onClose={() => setRecipient(null)}>
        <div className="gl-form">
          <h2>{method === 'COD' ? 'Xác nhận đơn hàng' : 'Thanh toán VNPay Sandbox'}</h2>
          {recipient && <div className="gl-recipient">
            <strong>{recipient.name} · {recipient.phone}</strong>
            <p>{recipient.email}</p>
            <p>{[recipient.address, recipient.ward, recipient.city].join(', ')}</p>
            <p>{items.reduce((sum, item) => sum + item.qty, 0)} sản phẩm · {method}</p>
          </div>}
          <p>{method === 'VNPAY' ? 'GlowLab sẽ giữ hàng và chuyển bạn tới VNPay Sandbox. Chỉ dùng thông tin thẻ thử nghiệm.' : 'Bạn có thể theo dõi và hủy đơn trong Đơn hàng của tôi trước khi giao.'}</p>
          <Button primary disabled={blocked} onClick={complete}>{busy ? 'Đang đặt đơn…' : method === 'VNPAY' ? 'Tiếp tục với VNPay' : 'Đặt hàng'} · {vnd(order.total)}</Button>
          <button type="button" disabled={busy} onClick={() => confirm.current.close()}>Quay lại</button>
        </div>
      </Modal>
    </div>
  );
}
