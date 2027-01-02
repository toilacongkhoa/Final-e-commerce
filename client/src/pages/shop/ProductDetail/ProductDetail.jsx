import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../../../store/auth';
import { useProduct, useProducts, useShades } from '../../../hooks/useProducts';
import { editorialPreviews, productGallery, shadeGroupFor } from '../../../lib/catalog';
import { track } from '../../../lib/tracker';
import Seo from '../../../components/Seo';
import ProductCard from '../../../components/product/ProductCard';
import Carousel from '../../../components/ui/Carousel';
import NotFound from '../NotFound';
import Gallery, { ShadeComparison } from './Gallery';
import { PurchasePanel, StickyBuy } from './PurchasePanel';
import ProductStory from './ProductStory';
import Reviews from './Reviews';
import './ProductDetail.css';

function ProductOverview({ product, group }) {
  const owner = useAuth((state) => state.user?.id ?? 'guest');
  const [quantity, setQuantity] = useState(1);
  const buyRow = useRef(null);
  const shades = useShades(group);
  const photos = productGallery(product);
  const { data } = useProducts({ category: product.category.slug, sort: 'rating', limit: 10 });
  const related = data?.items.filter((item) =>
    item.id !== product.id && !group.some((option) => option.slug === item.slug)
  ).slice(0, 8) ?? [];
  const previews = editorialPreviews(related);
  const reviewKey = 'gl_reviews_' + owner + '_' + product.slug;
  const [changes, update] = useState({});
  const local = changes[reviewKey] ?? JSON.parse(sessionStorage.getItem(reviewKey) ?? '[]');
  function saveReview(review) {
    const next = [review, ...local].slice(0, 20);
    sessionStorage.setItem(reviewKey, JSON.stringify(next));
    update({ ...changes, [reviewKey]: next });
  }
  const ratingCount = (product.ratingCount ?? 0) + local.length;
  const reviewed = local.length ? {
    ...product, reviews: [...local, ...product.reviews], ratingCount,
    ratingAvg: (Number(product.ratingAvg ?? 0) * (product.ratingCount ?? 0) + local.reduce((sum, r) => sum + r.rating, 0)) / ratingCount,
  } : product;
  const purchase = { product: reviewed, shades, quantity: Math.min(quantity, product.stock || 1), buyRow };

  return (
    <article className="store-detail">
      <Seo title={`${product.name} | ${product.brand.name}`} description={product.description?.slice(0, 155)} />
      <div className="detail-top">
        <Gallery key={product.id} product={product} photos={photos} />
        <PurchasePanel {...purchase} setQuantity={setQuantity} />
      </div>
      {shades.length > 1 && shades.every((shade) => shade.image) && (
        <ShadeComparison product={product} shades={shades} />
      )}
      <ProductStory key={`story-${product.id}`} product={product} photos={photos} />
      {related.length > 0 && (
        <section className="store-section" aria-label="Sản phẩm cùng loại">
          <Carousel className="store-product-rail" items={related} label="Sản phẩm"
            heading={<h2 className="store-heading">Có thể bạn thích</h2>}
            link={<Link className="store-text-link" to={`/danh-muc/${product.category.slug}`}>Xem tất cả</Link>}
            renderItem={(item, index) => <ProductCard product={item} preview={previews[index]} />} />
        </section>
      )}
      <Reviews key={reviewKey} product={reviewed} onSave={saveReview} />
      <StickyBuy {...purchase} />
    </article>
  );
}

export default function ProductDetail() {
  const { slug } = useParams();
  const { data: product, isPending, isError, error, refetch } = useProduct(slug);

  useEffect(() => {
    if (product) track('product_view', { productId: product.id, price: product.salePrice ?? product.price });
  }, [product]);

  if (isPending) return <p className="store-status" role="status">Đang tải sản phẩm…</p>;
  if (error?.response?.status === 404) return <NotFound />;
  if (isError) return <p role="status" className="store-status">Chưa tải được sản phẩm. <button type="button" className="store-text-link" onClick={() => refetch()}>Thử lại</button></p>;
  const group = shadeGroupFor(slug) ?? [];
  return <ProductOverview product={product} group={group} key={group[0]?.slug ?? slug} />;
}
