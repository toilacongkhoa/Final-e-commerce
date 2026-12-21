// TODO(SV2, tuần 1): bộ lọc thương hiệu, khoảng giá, vấn đề da; phân trang.
import { useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { SKIN_LABEL } from '../../lib/format';
import ProductCard from '../../components/ProductCard';
import Seo from '../../components/Seo';

export default function ProductList() {
  const { category } = useParams();
  const [params, setParams] = useSearchParams();
  const filters = { category, q: params.get('q') || undefined, skin: params.get('skin') || undefined, sort: params.get('sort') || 'newest' };
  const { data, isLoading } = useQuery({ queryKey: ['products', filters], queryFn: () => api.get('/products', { params: filters }).then((r) => r.data) });
  const set = (k, v) => { const n = new URLSearchParams(params); if (v) n.set(k, v); else n.delete(k); setParams(n); };

  return (
    <>
      <Seo title={filters.q ? `Tìm "${filters.q}"` : 'Sản phẩm'} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-semibold">{filters.q ? `Kết quả cho "${filters.q}"` : 'Sản phẩm'}</h1>
        <select className="input w-auto" value={filters.skin ?? ''} onChange={(e) => set('skin', e.target.value)} aria-label="Loại da">
          <option value="">Mọi loại da</option>
          {Object.entries(SKIN_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select className="input w-auto" value={filters.sort} onChange={(e) => set('sort', e.target.value)} aria-label="Sắp xếp">
          <option value="newest">Mới nhất</option>
          <option value="price_asc">Giá tăng dần</option>
          <option value="price_desc">Giá giảm dần</option>
          <option value="rating">Đánh giá cao</option>
        </select>
      </div>
      {isLoading ? <p className="text-gray-500">Đang tải...</p> : (
        <>
          <p className="mb-3 text-sm text-gray-500">{data.total} sản phẩm</p>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{data.items.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </>
      )}
    </>
  );
}
