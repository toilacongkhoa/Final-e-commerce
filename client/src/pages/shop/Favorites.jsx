import { useQuery } from '@tanstack/react-query';
import { useFavorites } from '../../store/favorites';
import { getProduct } from '../../services/product.service';
import ProductCard from '../../components/product/ProductCard';
import Button from '../../components/ui/Button';
import Seo from '../../components/Seo';
import '../../components/product/ProductGrid.css';

function SavedItem({ slug, remove }) {
  const item = useQuery({ queryKey: ['product', slug], queryFn: () => getProduct(slug) });
  if (item.isPending) return <p role="status" className="store-status">Đang tải sản phẩm…</p>;
  if (item.isError) return (
    <div className="gl-empty">
      <p>Chưa tải được {slug.replaceAll('-', ' ')}.</p>
      <Button onClick={() => item.refetch()}>Thử lại</Button>
      <button className="store-text-link" onClick={remove}>Bỏ yêu thích</button>
    </div>
  );
  return <ProductCard product={item.data} collection />;
}

export default function Favorites() {
  const { slugs, toggle } = useFavorites();
  return (
    <section className="gl-flow">
      <Seo title="Sản phẩm yêu thích" />
      <h1 className="store-heading">Sản phẩm yêu thích</h1>
      <p className="gl-note mt-3 mb-6">{slugs.length} sản phẩm · Lưu trên trình duyệt này theo tài khoản hoặc khách ghé thăm.</p>
      {slugs.length ? <div className="collection-grid is-compact">
        {slugs.map((slug) => <SavedItem key={slug} slug={slug} remove={() => toggle(slug)} />)}
      </div> : <div className="gl-empty">
        <h2>Chưa có sản phẩm yêu thích</h2>
        <p>Nhấn vào trái tim trên sản phẩm để lưu lại.</p>
        <Button to="/san-pham" primary>Khám phá sản phẩm ↗</Button>
      </div>}
    </section>
  );
}
