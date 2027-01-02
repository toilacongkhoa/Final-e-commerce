import { useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import { useProduct } from '../../../hooks/useProducts';
import useReducedMotion from '../../../hooks/useReducedMotion';
import { vnd } from '../../../lib/format';
import './HeroBanner.css';

// Animation assets and specifications pair with the catalog products by slug.
const scenes = [
  {
    id: 'dew', slug: 'dewdrop-serum', name: 'Dewdrop', suffix: 'Serum', category: 'Serum cấp ẩm',
    size: '30 ml', texture: 'Tinh chất lỏng', routine: 'Sau làm sạch',
  },
  {
    id: 'cloud', slug: 'cloud-wash', name: 'Cloud', suffix: 'Wash', category: 'Gel rửa mặt',
    size: '100 ml', texture: 'Gel tạo bọt', routine: 'Bước làm sạch',
  },
  {
    id: 'soft', slug: 'soft-seal-cream', name: 'Soft Seal', suffix: 'Cream', category: 'Kem dưỡng ẩm',
    size: '50 g', sizeLabel: 'Khối lượng', texture: 'Kem mịn', routine: 'Bước cuối',
  },
];

const sceneName = ({ name, suffix }) => `${name} ${suffix}`;

export default function HeroBanner() {
  const [index, setIndex] = useState(0);
  const [transition, setTransition] = useState(null);
  const gesture = useRef(null);
  const reducedMotion = useReducedMotion();
  const moving = !reducedMotion && transition;
  const scene = scenes[index];
  const { addToCart } = useOutletContext();
  const { data: product, isError, isFetching, refetch } = useProduct(scene.slug);
  const price = product && vnd(product.salePrice ?? product.price);
  const name = product?.name ?? sceneName(scene);
  const available = product?.stock > 0;
  let buyLabel = 'Đang tải…';
  if (product) buyLabel = available ? 'Thêm vào giỏ' : 'Hết hàng';
  else if (isError && !isFetching) buyLabel = 'Tải lại sản phẩm';

  function buy() {
    if (available) addToCart(product);
    else if (isError) refetch();
  }

  function changeScene(step, offset = 0) {
    if (step === 0) return;
    setTransition(reducedMotion ? null : { from: index, direction: Math.sign(step), offset });
    setIndex((index + step + scenes.length) % scenes.length);
  }

  function startDrag(event) {
    if (!event.isPrimary || event.button !== 0 || event.target.closest('a, button')) return;
    const root = event.currentTarget;
    root.setPointerCapture(event.pointerId);
    gesture.current = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      pack: root.querySelector('.is-current .hero-pack'), offset: 0,
    };
  }

  function moveDrag(event) {
    const drag = gesture.current;
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.axis && Math.max(Math.abs(dx), Math.abs(dy)) >= 8) {
      drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    }
    if (drag.axis !== 'x' || reducedMotion) return;
    // Move only the bottle during a drag, without rendering the whole banner on each frame.
    drag.offset = Math.max(-100, Math.min(100, dx * 0.55));
    drag.pack.classList.add('is-dragging');
    drag.pack.style.transform = `translateX(${drag.offset}px)`;
  }

  function endDrag(event) {
    const drag = gesture.current;
    if (drag?.id !== event.pointerId) return;
    gesture.current = null;
    drag.pack.classList.remove('is-dragging');
    drag.pack.style.removeProperty('transform');
    const dx = event.clientX - drag.x;
    if (event.type === 'pointerup' && drag.axis === 'x' && Math.abs(dx) >= 44) {
      changeScene(dx < 0 ? 1 : -1, drag.offset);
    }
  }

  function handleKeys(event) {
    if (!event.target.closest('.hero-steps')) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const step = event.key === 'ArrowLeft' ? -1 : 1;
    const next = (index + step + scenes.length) % scenes.length;
    changeScene(step);
    event.currentTarget.querySelectorAll('.hero-steps button')[next].focus({ preventScroll: true });
  }

  return (
    <section className="store-hero" data-moving={!!moving} aria-labelledby="store-hero-title"
      style={{ '--direction': moving?.direction, '--release': `${moving?.offset ?? 0}px` }}
      onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag}
      onPointerCancel={endDrag} onLostPointerCapture={endDrag} onKeyDown={handleKeys}>
      <div className="hero-backdrops" aria-hidden="true">
        {scenes.map(({ id }, position) => (
          <div key={id} data-scene={id}
            className={`hero-backdrop ${position === index ? 'is-current' : ''}`}
            hidden={position !== index && position !== moving?.from}
            onAnimationEnd={() => setTransition(null)} />
        ))}
      </div>
      <div className="hero-intro">
        <p className="hero-category">{scene.category}</p>
        <h1 id="store-hero-title">{name === sceneName(scene) ? <>{scene.name} <em>{scene.suffix}</em></> : name}</h1>
        <p className="hero-price">{price}</p>
        <p className="hero-description">{product?.description}</p>
      </div>
      <div className="hero-artwork" aria-hidden="true">
        {scenes.map(({ id }, position) => (
          <div key={id} data-scene={id}
            className={`hero-art ${position === index ? 'is-current' : ''}`}
            hidden={position !== index && position !== moving?.from}>
            <div className="hero-pack">
              <img src={`/storefront/hero/${id}_cut.webp`} alt="" draggable={false}
                decoding="async" fetchpriority={position === 0 ? 'high' : 'low'} />
            </div>
          </div>
        ))}
      </div>
      <div className="hero-side">
        <dl className="hero-specs" aria-label="Thông số sản phẩm">
          <div><dt>{scene.sizeLabel ?? 'Dung tích'}</dt><dd>{scene.size}</dd></div>
          <div><dt>Kết cấu</dt><dd>{scene.texture}</dd></div>
          <div><dt>Bước dưỡng</dt><dd>{scene.routine}</dd></div>
        </dl>
        <Button className="hero-buy" onClick={buy}
          disabled={!available && (!isError || isFetching || !!product)}
          aria-label={`${buyLabel} · ${name}`}>
          {buyLabel}{available && <span aria-hidden="true">+</span>}
        </Button>
      </div>
      <div className="hero-steps" role="group" aria-label="Đổi sản phẩm">
        {scenes.map((scene, position) => (
          <button key={scene.id} type="button" aria-label={sceneName(scene)} aria-current={position === index || undefined}
            onClick={() => changeScene(position - index)} />
        ))}
      </div>
      <span className="sr-only" aria-live="polite">{name}, {price && `${price}, `}{index + 1} / {scenes.length}</span>
    </section>
  );
}
