import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useProducts } from '../../../hooks/useProducts';
import { editorialPreviews, homeCategoryImages, homeSkinImages, SHOP_GROUPS } from '../../../lib/catalog';
import Carousel from '../../../components/ui/Carousel';
import ProductCard, { ProductPlaceholder } from '../../../components/product/ProductCard';

const loadingCards = Array.from({ length: 4 }, (_, id) => ({ id }));
const reservedImages = [...Object.values(homeCategoryImages), ...Object.values(homeSkinImages)];

const collections = [
  { slug: '', name: 'Nổi bật' },
  ...SHOP_GROUPS,
  { slug: 'son-moi', name: 'Son môi' },
];

export default function FeaturedProducts() {
  const [category, setCategory] = useState('');
  const products = useProducts({ category: category || undefined, sort: 'rating', limit: 8 });
  const items = products.data?.items ?? [];
  const previews = editorialPreviews(items, reservedImages);

  const tabs = (
    <div className="store-filter-tabs flex items-center" role="group" aria-label="Chọn bộ sưu tập">
      {collections.map(({ slug, name }) => (
        <button key={slug} type="button" aria-pressed={category === slug} onClick={() => setCategory(slug)}>
          {name}
        </button>
      ))}
    </div>
  );

  return (
    <section className="store-wrap store-section store-featured" aria-label="Bộ sưu tập sản phẩm">
      <Carousel slideKey={category} className="store-product-rail" loading={products.isPending}
        items={products.isPending ? loadingCards : items}
        label="Sản phẩm" heading={tabs}
        renderItem={(product, index) => products.isPending ? <ProductPlaceholder /> : <ProductCard product={product} preview={previews[index]} />}
        link={<Link className="store-text-link" to={category ? `/danh-muc/${category}` : '/san-pham'}>Xem tất cả</Link>}
      />
      {products.isPending && <p className="sr-only" role="status">Đang tải sản phẩm…</p>}
      {products.isError && <p className="store-status" role="status">Chưa tải được sản phẩm. <button className="store-text-link" type="button" onClick={() => products.refetch()}>Thử lại</button></p>}
      {products.data?.items.length === 0 && <p className="store-status">Chưa có sản phẩm trong danh mục này.</p>}
    </section>
  );
}
