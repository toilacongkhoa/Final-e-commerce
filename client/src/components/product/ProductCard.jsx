import { useCallback, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { productImage, shadeGroupFor } from '../../lib/catalog';
import { SKIN_LABEL, vnd } from '../../lib/format';
import Button from '../ui/Button';
import FavoriteButton from './FavoriteButton';
import QuickBuy from './QuickBuy';
import './ProductCard.css';

export function ProductPlaceholder() {
  return (
    <div className="product-placeholder" aria-hidden="true">
      <div className="product-placeholder-image" />
    </div>
  );
}

export default function ProductCard({ product, preview = null, collection = false }) {
  const image = productImage(product);
  const { addToCart } = useOutletContext();
  const [open, setOpen] = useState(false);
  const [visited, setVisited] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [loadedPreview, setLoadedPreview] = useState(null);
  const close = useCallback(() => setOpen(false), []);
  const trigger = useRef(null);
  function showOptions(event) {
    trigger.current = event.currentTarget;
    setVisited(true);
    if (preview) setShowPreview(true);
    setOpen(true);
  }
  const price = vnd(product.salePrice ?? product.price);
  const available = product.stock >= 1;
  const shades = shadeGroupFor(product.slug);

  return (
    <article className={collection ? 'store-product-card collection-card' : 'store-product-card'}
      data-open={open} data-preview-ready={Boolean(preview && loadedPreview === preview)}
      onPointerEnter={(event) => {
        if (preview && event.pointerType !== 'touch') setShowPreview(true);
      }}
      onFocus={(event) => {
        if (preview && event.target.matches(':focus-visible')) setShowPreview(true);
      }}>
      <Link to={`/san-pham/${product.slug}`} tabIndex={open ? -1 : 0}>
        <p className="collection-brand">{product.brand?.name}</p>
        <div className="store-product-media">
          <img src={image.url} alt={image.illustration ? '' : image.alt ?? ''} loading="lazy" width="400" height="400" />
        </div>
        <div className="store-product-info">
          {product.ratingCount > 0 && (
            <span className="collection-rating">★ {Number(product.ratingAvg).toFixed(1)} ({product.ratingCount})</span>
          )}
          <h3>{product.name}</h3>
          <span className="collection-price">
            {product.salePrice != null && <del>{vnd(product.price)}</del>}
            {price}
          </span>
          <span className="collection-skin">{product.skinTypes.map((type) => SKIN_LABEL[type]).join(' · ')}</span>
        </div>
        {showPreview && preview && (
          <div className="store-product-alt">
            <img key={preview} src={preview} alt="" decoding="async"
              onLoad={() => setLoadedPreview(preview)} onError={() => setLoadedPreview(null)} />
          </div>
        )}
      </Link>
      <FavoriteButton product={product} tabIndex={open ? -1 : 0} />
      {collection && (
        <button type="button" className="collection-add" disabled={!available} tabIndex={open ? -1 : 0}
          aria-label={shades ? `Chọn màu ${product.name}` : `Thêm ${product.name} vào giỏ, ${price}`}
          onClick={shades ? showOptions : () => addToCart(product)}>{available ? '+' : 'Hết hàng'}</button>
      )}
      <Button className="store-buy" disabled={!available} aria-expanded={open} tabIndex={open ? -1 : 0}
        aria-label={available ? `Mua nhanh ${product.name}, ${price}` : 'Hết hàng'} onClick={showOptions}>
        <span className="store-buy-name">{product.name}</span>
        {available ? 'Mua nhanh' : 'Hết hàng'} · {price}
      </Button>
      {visited && <QuickBuy product={product} group={shades} open={open} close={close} trigger={trigger} />}
    </article>
  );
}
