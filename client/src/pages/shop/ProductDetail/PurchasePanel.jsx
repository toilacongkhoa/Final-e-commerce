import FavoriteButton from '../../../components/product/FavoriteButton';
import { useEffect, useId, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import { useProducts } from '../../../hooks/useProducts';
import useReducedMotion from '../../../hooks/useReducedMotion';
import { productImage } from '../../../lib/catalog';
import { CONCERN_LABEL, SKIN_LABEL, vnd } from '../../../lib/format';

function ShadePicker({ shades, product, compact }) {
  const [hover, setHover] = useState(null);
  const current = shades.find((item) => item.slug === product.slug);
  if (!current || shades.length < 2) return null;
  return (
    <div className="detail-shades">
      {!compact && <p>Tông màu <strong>{hover ?? current.name}</strong></p>}
      <nav className="flex gap-3" aria-label="Chọn tông màu">
        {shades.map(({ slug, name, color }) => (
          <Link key={slug} to={`/san-pham/${slug}`} className="store-swatch"
            style={{ backgroundColor: color }} aria-label={name} title={name}
            onMouseEnter={() => setHover(name)} onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(name)} onBlur={() => setHover(null)}
            aria-current={slug === product.slug ? 'page' : undefined} />
        ))}
      </nav>
    </div>
  );
}

function BuyButton({ product, quantity }) {
  const { addToCart } = useOutletContext();
  const price = product.salePrice ?? product.price;
  return (
    <Button disabled={!product.stock} onClick={() => addToCart(product, quantity)}>
      {product.stock ? `Thêm vào giỏ${quantity > 1 ? ' × ' + quantity : ''} · ${vnd(price * quantity)}` : 'Hết hàng'}
    </Button>
  );
}

export function StickyBuy({ product, quantity, shades, buyRow }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    // A fast scroll can skip the entire button between two frames on mobile.
    const row = buyRow.current;
    const update = () => setVisible(row.getBoundingClientRect().bottom <= 0);
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [buyRow]);

  return (
    <div className="detail-dock" data-visible={visible} inert={visible ? undefined : ''}>
      <div>
        <strong>{product.name}</strong>
        <ShadePicker shades={shades} product={product} compact />
        <BuyButton product={product} quantity={quantity} />
      </div>
    </div>
  );
}

function Extras({ product }) {
  const { addExtras } = useOutletContext();
  const [selected, setSelected] = useState([]);
  const { data } = useProducts({ category: product.category.parent?.slug, sort: 'rating', limit: 24 });
  const items = data?.items.filter((item) =>
    item.stock && item.category.slug !== product.category.slug && item.category.slug !== 'dac-tri-mun'
  ).slice(0, 3);
  if (!items?.length) return null;
  const chosen = items.filter((item) => selected.includes(item.id));
  const total = chosen.reduce((sum, item) => sum + Number(item.salePrice ?? item.price), 0);

  return (
    <section className="detail-extras">
      <h2>Gợi ý mua kèm</h2>
      {items.map((item) => (
        <label key={item.id}>
          <img src={productImage(item).url} width="66" height="66" alt="" loading="lazy" />
          <span><small>{item.brand.name}</small><strong>{item.name}</strong>{vnd(item.salePrice ?? item.price)}</span>
          <input type="checkbox" checked={selected.includes(item.id)}
            onChange={(e) => setSelected(e.target.checked ? [...selected, item.id] : selected.filter((id) => id !== item.id))} />
        </label>
      ))}
      <Button disabled={!chosen.length} onClick={() => { addExtras(chosen); setSelected([]); }}>
        {chosen.length ? `Thêm ${chosen.length} món · ${vnd(total)}` : 'Chọn sản phẩm mua kèm'}
      </Button>
    </section>
  );
}

function Disclosure({ label, children }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="detail-disclosure">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        {label}<span aria-hidden="true" />
      </button>
      <div id={id} inert={open ? undefined : ''} aria-hidden={!open}>
        <div>{children}</div>
      </div>
    </div>
  );
}

export function PurchasePanel({ product, shades, quantity, setQuantity, buyRow }) {
  const reduced = useReducedMotion();
  const { skinTypes, concerns, ingredients, ratingCount, ratingAvg } = product;

  function showReviews() {
    const reviews = document.getElementById('product-reviews');
    reviews.focus({ preventScroll: true });
    reviews.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth' });
  }

  return (
    <section className="detail-panel" aria-label="Thông tin và mua sản phẩm">
      <div className="gl-row"><h1 className="store-heading">{product.name}</h1><FavoriteButton product={product} /></div>
      <div className="detail-meta">
        <nav aria-label="Đường dẫn trang">
          <Link to="/san-pham">Cửa hàng</Link> / <Link to={`/danh-muc/${product.category.slug}`}>{product.category.name}</Link>
        </nav>
        <button type="button" onClick={showReviews}>
          {ratingCount > 0 ? `★ ${Number(ratingAvg).toFixed(1)} (${ratingCount})` : '☆ Chưa có đánh giá'}
        </button>
      </div>
      <p className="detail-description">{product.description}</p>
      <p className="detail-brand">{product.brand.name}{product.brand.origin && ' · ' + product.brand.origin}</p>
      <div className="detail-options">
        <ShadePicker product={product} shades={shades} />
        <div className="detail-price">
          <strong>{vnd(product.salePrice ?? product.price)}</strong>
          {product.salePrice != null && <del>{vnd(product.price)}</del>}
          {product.stock > 0 && (
            <div className="detail-quantity">
              <button type="button" aria-label="Giảm số lượng" disabled={quantity <= 1} onClick={() => setQuantity(quantity - 1)}>−</button>
              <output>{quantity}</output>
              <button type="button" aria-label="Tăng số lượng" disabled={quantity >= product.stock} onClick={() => setQuantity(quantity + 1)}>+</button>
            </div>
          )}
        </div>
        <div ref={buyRow} className="detail-buy"><BuyButton product={product} quantity={quantity} /></div>
      </div>
      <Extras product={product} />
      {(skinTypes.length > 0 || concerns.length > 0) && (
        <Disclosure label="Phù hợp với">
          <div className="detail-tags">
            {skinTypes.map((skin) => <Link key={skin} to={`/san-pham?skin=${skin}`}>{SKIN_LABEL[skin] ?? skin}</Link>)}
            {concerns.map((key) => <Link key={key} to={`/san-pham?concern=${key}`}>{CONCERN_LABEL[key] ?? key}</Link>)}
          </div>
        </Disclosure>
      )}
      {ingredients.length > 0 && (
        <Disclosure label="Thành phần nổi bật">
          {ingredients.map(({ ingredient }) => <p key={ingredient.id}><Link className="store-text-link" to={`/thanh-phan/${ingredient.slug}?san-pham=${product.slug}`}>{ingredient.name} ↗</Link> · {ingredient.function}</p>)}
        </Disclosure>
      )}
      <Disclosure label="Thông tin sản phẩm">
        <p>Mã hàng · {product.sku}</p>
        {product.barcode && <p>Mã vạch · {product.barcode}</p>}
        {product.usageDays > 0 && <p>Thời gian dùng ước tính · {product.usageDays} ngày</p>}
      </Disclosure>
    </section>
  );
}
