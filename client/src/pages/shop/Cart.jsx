import { Link } from 'react-router-dom';
import { cartTotal, useCart } from '../../store/cart';
import { vnd } from '../../lib/format';
import Seo from '../../components/Seo';

export default function Cart() {
  const { items, setQty, remove } = useCart();
  const total = useCart(cartTotal);
  if (!items.length) return <div className="py-16 text-center"><Seo title="Giỏ hàng" /><p className="mb-4">Giỏ hàng đang trống.</p><Link to="/" className="btn-primary">Mua sắm ngay</Link></div>;
  return (
    <div className="grid gap-6 md:grid-cols-3">
      <Seo title="Giỏ hàng" />
      <div className="card divide-y md:col-span-2">
        {items.map((i) => (
          <div key={i.id} className="flex items-center gap-4 p-4">
            <img src={i.image} alt={i.name} width="64" height="64" className="h-16 w-16 rounded object-cover" />
            <Link to={`/san-pham/${i.slug}`} className="flex-1 text-sm font-medium">{i.name}</Link>
            <input type="number" min="1" className="input w-20" value={i.qty} onChange={(e) => setQty(i.id, Number(e.target.value))} aria-label="Số lượng" />
            <span className="w-28 text-right text-sm font-semibold">{vnd(i.price * i.qty)}</span>
            <button className="text-sm text-gray-400 hover:text-red-600" onClick={() => remove(i.id)}>Xóa</button>
          </div>
        ))}
      </div>
      <div className="card h-fit space-y-3 p-4">
        <div className="flex justify-between"><span>Tạm tính</span><b>{vnd(total)}</b></div>
        <Link to="/thanh-toan" className="btn-primary w-full">Tiến hành thanh toán</Link>
      </div>
    </div>
  );
}
