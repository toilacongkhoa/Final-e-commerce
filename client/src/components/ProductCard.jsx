import { Link } from 'react-router-dom';
import { vnd } from '../lib/format';

export default function ProductCard({ p }) {
  const img = p.images?.[0];
  return (
    <Link to={`/san-pham/${p.slug}`} className="card group overflow-hidden transition hover:shadow-md">
      <img src={img?.url} alt={img?.alt ?? p.name} loading="lazy" width="300" height="300" className="aspect-square w-full object-cover" />
      <div className="space-y-1 p-3">
        <div className="text-xs uppercase text-gray-500">{p.brand?.name}</div>
        <h3 className="line-clamp-2 text-sm font-medium group-hover:text-brand-700">{p.name}</h3>
        <div className="flex items-baseline gap-2">
          <span className="font-semibold text-brand-700">{vnd(p.salePrice ?? p.price)}</span>
          {p.salePrice && <span className="text-xs text-gray-400 line-through">{vnd(p.price)}</span>}
        </div>
      </div>
    </Link>
  );
}
