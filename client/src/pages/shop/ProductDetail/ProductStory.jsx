import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { productImage } from '../../../lib/catalog';
import { SKIN_LABEL, CONCERN_LABEL } from '../../../lib/format';

function IngredientSpotlight({ ingredients, photo, slug }) {
  const [active, setActive] = useState(ingredients[0].ingredient);
  return (
    <section className="detail-pair detail-ingredients">
      <div className="detail-photo">
        <img className="store-zoom" loading="lazy" src={photo.url} alt={photo.alt ?? ''} />
      </div>
      <div className="detail-ingredient-list">
        <h2>Thành phần nổi bật</h2>
        {ingredients.map(({ ingredient }) => (
          <button key={ingredient.id} type="button" aria-pressed={active.id === ingredient.id}
            onPointerEnter={(e) => { if (e.pointerType === 'mouse') setActive(ingredient); }}
            onFocus={() => setActive(ingredient)} onClick={() => setActive(ingredient)}>
            {ingredient.name}
          </button>
        ))}
        <div aria-live="polite">
          <p key={active.id}><strong>{active.function}</strong>{active.description}</p>
        </div>
        <Link className="store-text-link" to={`/thanh-phan/${active.slug}?san-pham=${slug}`}>Xem thành phần ↗</Link>
      </div>
    </section>
  );
}

function RoutineVideo() {
  const video = useRef(null);
  const [started, setStarted] = useState(false);
  return (
    <div className="detail-video">
      <video ref={video} playsInline muted controls={started} preload="none"
        aria-label="Thoa kem dưỡng dưới nắng sớm" poster="/storefront/skin-quiz.webp"
        src="/storefront/daylight.mp4" onPlay={() => setStarted(true)} onEnded={() => setStarted(false)} />
      {!started && (
        <button type="button" onClick={() => video.current.play().catch(() => setStarted(true))}>
          <span>Chăm sóc da cùng GlowLab</span>
          <span aria-hidden="true">▶</span>
        </button>
      )}
    </div>
  );
}

export default function ProductStory({ product, photos }) {
  const image = productImage(product);
  const facts = [
    ['Thương hiệu', product.brand.name],
    ['Xuất xứ thương hiệu', product.brand.origin],
    ['Loại da', product.skinTypes.map((skin) => SKIN_LABEL[skin] ?? skin).join(', ')],
    ['Vấn đề da', product.concerns.map((key) => CONCERN_LABEL[key] ?? key).join(', ')],
    ['Thời gian dùng ước tính', product.usageDays && product.usageDays + ' ngày'],
  ];
  return (
    <div className="detail-story">
      <section className="detail-pair">
        <div className="detail-facts">
          <h2>{product.description || product.name}</h2>
          <dl>
            {facts.map(([name, value]) => value ? (
              <div key={name}><dt>{name}</dt><dd>{value}</dd></div>
            ) : null)}
          </dl>
        </div>
        <div className="detail-photo">
          <img className="store-zoom" loading="lazy" src={image.url} alt={image.alt ?? product.name} />
        </div>
      </section>
      {product.category.parent?.slug === 'cham-soc-da-mat' && <RoutineVideo />}
      {product.ingredients.length > 0 && (
        <IngredientSpotlight slug={product.slug} ingredients={product.ingredients} photo={photos.at(-1)} />
      )}
    </div>
  );
}
