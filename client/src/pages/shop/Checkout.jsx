// TODO(SV2, tuần 2): form địa chỉ, áp voucher (apply_voucher), chọn VNPay/COD, gọi POST /api/orders rồi
// POST /api/payments/vnpay/create và chuyển hướng tới paymentUrl. Gửi kèm getUtm() để lưu nguồn đơn.
import { useEffect } from 'react';
import { cartTotal, useCart } from '../../store/cart';
import { track } from '../../lib/tracker';
import Seo from '../../components/Seo';

export default function Checkout() {
  const total = useCart(cartTotal);
  useEffect(() => { track('begin_checkout', { cart_value: total }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="card p-8"><Seo title="Thanh toán" /><h1 className="text-xl font-semibold">Thanh toán</h1><p className="mt-2 text-gray-500">Đang xây dựng (SV2, tuần 2).</p></div>;
}
