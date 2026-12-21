import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import ProductCard from '../../components/ProductCard';
import Seo from '../../components/Seo';

export default function Home() {
  const { data } = useQuery({ queryKey: ['products', 'home'], queryFn: () => api.get('/products', { params: { sort: 'rating', limit: 8 } }).then((r) => r.data) });
  return (
    <>
      <Seo description="Mỹ phẩm chính hãng, chăm sóc da theo loại da với Skin Quiz miễn phí." />
      <section className="mb-8 rounded-2xl bg-brand-50 p-8 md:p-12">
        <h1 className="mb-3 text-3xl font-bold md:text-4xl">Hiểu làn da, chọn đúng sản phẩm</h1>
        <p className="mb-6 max-w-xl text-gray-600">Làm Skin Quiz 2 phút để biết loại da của bạn và nhận routine chăm sóc phù hợp.</p>
        <Link to="/skin-quiz" className="btn-primary">Làm Skin Quiz</Link>
      </section>
      <h2 className="mb-4 text-xl font-semibold">Sản phẩm nổi bật</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {data?.items.map((p) => <ProductCard key={p.id} p={p} />)}
      </div>
    </>
  );
}
