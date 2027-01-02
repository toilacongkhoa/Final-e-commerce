import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { editorialPreviews } from '../../lib/catalog';
import ProductCard, { ProductPlaceholder } from './ProductCard';
import './ProductGrid.css';

export default function ProductGrid({ items, promotions = [], compact }) {
  const layout = compact ? 'collection-grid is-compact' : 'collection-grid';
  if (!items) return (
    <div className={layout} role="status">
      <span className="sr-only">Đang tải sản phẩm…</span>
      {Array.from({ length: 6 }, (_, index) => <ProductPlaceholder key={index} />)}
    </div>
  );

  const previews = editorialPreviews(items, promotions.map(({ image }) => `/storefront/${image}.webp`));
  return (
    <div className={layout}>
      {items.map((product, index) => {
        const promo = promotions.find((item) => item.index === index);
        return (
          <Fragment key={product.id}>
            {promo && (
              <Link className="collection-promo" to={promo.path}>
                <img className="store-zoom" src={`/storefront/${promo.image}.webp`} alt="" loading="lazy" />
                <span>{promo.title}</span>
                <span>{promo.link}</span>
              </Link>
            )}
            <ProductCard product={product} preview={previews[index]} collection />
          </Fragment>
        );
      })}
    </div>
  );
}
