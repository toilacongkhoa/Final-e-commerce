import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useProducts } from '../../hooks/useProducts';
import { productImage, shadeGroups } from '../../lib/catalog';
import { vnd } from '../../lib/format';
import { useCart } from '../../store/cart';
import Button from '../ui/Button';

function ShadeMenu({ options, current, onSelect }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
  function dismiss() {
    setOpen(false);
    trigger.current.focus({ preventScroll: true });
  }

  return (
    <div onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
      onKeyDown={(e) => {
        if (open && e.key === 'Escape') {
          e.preventDefault();
          dismiss();
        }
      }}>
      <button type="button" ref={trigger} className="cart-shade-trigger" aria-expanded={open}
        aria-label={`Chọn màu, ${current.name}`} onClick={() => setOpen(!open)}>
        {current.name} <span aria-hidden="true">▾</span>
      </button>
      <div className="cart-shades" inert={open ? undefined : ''} role="group" aria-label="Tông màu">
        {options.map((shade) => (
          <button type="button" key={shade.slug} aria-pressed={current.slug === shade.slug}
            onClick={() => { onSelect(shade.slug); dismiss(); }}>
            <span style={{ background: shade.color }} />{shade.name}
          </button>
        ))}
        <button type="button" className="cart-close" onClick={dismiss} aria-label="Đóng bảng màu">×</button>
      </div>
    </div>
  );
}

export default function CartSuggestion({ items, onNavigate }) {
  const { data } = useProducts({ category: 'trang-diem', limit: 24 });
  const add = useCart((state) => state.add);
  const [slug, setSlug] = useState(null);
  const removedId = useCart((state) => state.removed?.item.id);
  const available = data?.items.filter((p) =>
    p.stock && p.id !== removedId && !items.some((item) => item.id === p.id)
  );
  if (!available?.length) return null;

  // Ưu tiên một dòng sản phẩm còn đủ màu để người mua chọn ngay trong giỏ.
  const options = shadeGroups.find((group) => group.every((shade) => available.some((p) => p.slug === shade.slug)));
  const current = options?.find((shade) => shade.slug === slug) ?? options?.[0];
  const product = available.find((p) => p.slug === current?.slug) ?? available[0];
  const image = productImage(product);
  const href = `/san-pham/${product.slug}`;

  return (
    <section className="cart-suggestion">
      <h3>{items.length ? <>Hoàn thiện <strong>routine</strong> của bạn</> : 'Có thể bạn thích'}</h3>
      <div className="cart-offer">
        <img src={image.url} alt="" key={product.id} width="76" height="76" />
        <div>
          <Link to={href} onClick={onNavigate}>{product.name}</Link>
          {current ? <ShadeMenu current={current} options={options} onSelect={setSlug} /> : <p>{product.brand.name}</p>}
        </div>
        <Button primary aria-label={`Thêm ${product.name} vào giỏ`}
          onClick={() => add({ ...product, images: [image] }, 1, 'cart')}>
          Thêm · {vnd(product.salePrice ?? product.price)}
        </Button>
      </div>
    </section>
  );
}
