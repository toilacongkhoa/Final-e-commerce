import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { track } from '../../lib/tracker';
import { CONCERN_LABEL, SKIN_LABEL, vnd } from '../../lib/format';
import { useCart } from '../../store/cart';
import Seo from '../../components/Seo';
import NotFound from './NotFound';

export default function ProductDetail() {
  const { slug } = useParams();
  const add = useCart((s) => s.add);
  const { data: p, isLoading, isError } = useQuery({ queryKey: ['product', slug], queryFn: () => api.get(`/products/${slug}`).then((r) => r.data) });

  useEffect(() => { if (p) track('product_view', { productId: p.id, price: p.salePrice ?? p.price }); }, [p]);

  if (isLoading) return <p className="text-gray-500">Đang tải...</p>;
  if (isError) return <NotFound />;

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <Seo title={`${p.name} | ${p.brand.name}`} description={p.description.slice(0, 155)} />
      <img src={p.images[0]?.url} alt={p.images[0]?.alt ?? p.name} width="600" height="600" className="card aspect-square w-full object-cover" />
      <div className="space-y-4">
        <div className="text-sm uppercase text-gray-500">{p.brand.name}</div>
        <h1 className="text-2xl font-semibold">{p.name}</h1>
        <div className="flex items-baseline gap-3">
          <span className="text-2xl font-bold text-brand-700">{vnd(p.salePrice ?? p.price)}</span>
          {p.salePrice && <span className="text-gray-400 line-through">{vnd(p.price)}</span>}
        </div>
        <p className="text-gray-700">{p.description}</p>
        <div className="flex flex-wrap gap-2 text-xs">
          {p.skinTypes.map((s) => <span key={s} className="rounded-full bg-brand-50 px-3 py-1 text-brand-700">{SKIN_LABEL[s]}</span>)}
          {p.concerns.map((c) => <span key={c} className="rounded-full bg-gray-100 px-3 py-1">{CONCERN_LABEL[c] ?? c}</span>)}
        </div>
        <button className="btn-primary" disabled={p.stock < 1} onClick={() => add(p)}>
          {p.stock < 1 ? 'Hết hàng' : 'Thêm vào giỏ'}
        </button>
        <div>
          <h2 className="mb-2 font-semibold">Thành phần nổi bật</h2>
          <ul className="space-y-1 text-sm text-gray-700">
            {p.ingredients.map(({ ingredient: i }) => <li key={i.id}><b>{i.name}</b>: {i.function}</li>)}
          </ul>
        </div>
        <p className="text-xs text-gray-400">Mã vạch: {p.barcode} · SKU: {p.sku}</p>
      </div>
    </div>
  );
}
