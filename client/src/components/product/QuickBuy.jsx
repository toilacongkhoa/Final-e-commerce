import { useEffect, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useProducts } from '../../hooks/useProducts';
import { productImage } from '../../lib/catalog';
import { vnd } from '../../lib/format';
import Button from '../ui/Button';

export default function QuickBuy({ product, group, open, close, trigger }) {
  const { addToCart } = useOutletContext();
  const [selectedSlug, setSelectedSlug] = useState(product.slug);
  const [quantity, setQuantity] = useState(1);
  const panel = useRef(null);
  const { data } = useProducts({ category: product.category?.slug, brand: product.brand?.slug, limit: 48 }, open && Boolean(group));
  const selected = data?.items.find((item) => item.slug === selectedSlug) ?? product;
  const shade = group?.find((item) => item.slug === selected.slug);

  useEffect(() => {
    if (!open) return;
    const box = panel.current;
    box.scrollTop = 0;
    box.querySelector('button').focus({ preventScroll: true });
    // Dùng đáy thẻ vì bảng đang trượt vào, chưa ở vị trí cuối.
    const bottom = box.parentElement.getBoundingClientRect().bottom;
    const top = bottom - box.offsetHeight;
    const header = document.querySelector('.store-header');
    const safeTop = (header?.offsetHeight ?? 0) + 12;
    if (bottom > window.innerHeight - 12) window.scrollBy(0, bottom - window.innerHeight + 12);
    else if (top < safeTop) window.scrollBy(0, top - safeTop);
    function outside(event) {
      if (!panel.current.contains(event.target) && !trigger.current.contains(event.target)) close();
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open, close, trigger]);

  function dismiss() {
    close();
    trigger.current.focus({ preventScroll: true });
  }

  return (
    <div className="store-quick swiper-no-swiping" ref={panel} role="group" aria-label="Mua nhanh"
      aria-hidden={!open} inert={open ? undefined : ''}
      onKeyDown={(event) => { if (event.key === 'Escape') dismiss(); }}>
      <button className="store-circle store-quick-close" aria-label="Đóng mua nhanh" type="button" onClick={dismiss}>−</button>
      <img src={productImage(selected).url} width="68" height="68" loading="lazy" alt="" />
      <Link className="store-quick-name" to={`/san-pham/${selected.slug}`}>{selected.name} ↗</Link>
      {shade && (
        <div>
          <p>Màu <strong>{shade.name}</strong></p>
          <div className="mt-2 flex flex-wrap gap-3">
            {group.map((item) => {
              const option = item.slug === product.slug ? product : data?.items.find((p) => p.slug === item.slug);
              return (
                <button type="button" className="store-swatch" key={item.slug} style={{ backgroundColor: item.color }}
                  disabled={!option?.stock} aria-label={item.name} aria-pressed={shade === item} title={item.name}
                  onClick={() => { setSelectedSlug(option.slug); setQuantity(1); }} />
              );
            })}
          </div>
        </div>
      )}
      <div className="store-quick-quantity">
        <button type="button" disabled={quantity === 1} aria-label="Giảm số lượng" onClick={() => setQuantity(quantity - 1)}>−</button>
        <span>{quantity}</span>
        <button type="button" disabled={quantity >= selected.stock} aria-label="Tăng số lượng" onClick={() => setQuantity(quantity + 1)}>+</button>
      </div>
      <Button primary disabled={!selected.stock} onClick={() => { dismiss(); addToCart(selected, quantity); setQuantity(1); }}>
        Thêm vào giỏ · {vnd((selected.salePrice ?? selected.price) * quantity)}
      </Button>
    </div>
  );
}
