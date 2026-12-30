import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from './ProductCard';
import './ProductGrid.css';

export default function ProductGrid({ items, promotions = [], compact }) {
  return (
    <div className={compact ? 'collection-grid is-compact' : 'collection-grid'}>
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
            <ProductCard product={product} collection />
          </Fragment>
        );
      })}
    </div>
  );
}
