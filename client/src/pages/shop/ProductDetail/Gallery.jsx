import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { productGallery } from '../../../lib/catalog';
import { Swiper, SwiperSlide } from 'swiper/react';
import { A11y } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/a11y';
import useReducedMotion from '../../../hooks/useReducedMotion';

export default function Gallery({ product, photos }) {
  const slider = useRef(null);
  const [index, setIndex] = useState(0);
  const reduced = useReducedMotion();

  return (
    <figure className="detail-gallery" aria-label={'Hình ảnh ' + product.name}>
      <Swiper modules={[A11y]} rewind grabCursor speed={reduced ? 0 : 520}
        a11y={{ slideLabelMessage: '{{index}} / {{slidesLength}}' }}
        onSwiper={(instance) => { slider.current = instance; }}
        onSlideChange={(instance) => setIndex(instance.activeIndex)}>
        {photos.map(({ url, alt, illustration }, i) => (
          <SwiperSlide key={url + i} className={illustration ? 'detail-packshot' : undefined}>
            <img src={url} alt={alt || product.name} fetchpriority={i === 0 ? 'high' : 'auto'} />
          </SwiperSlide>
        ))}
      </Swiper>
      {photos.length > 1 && (
        <div className="detail-thumbs">
          {photos.map(({ url, alt }, i) => (
            <button type="button" key={url + i} aria-label={`Ảnh ${i + 1} · ${alt || product.name}`}
              aria-pressed={index === i} onClick={() => slider.current.slideTo(i)}>
              <img src={url} alt="" />
            </button>
          ))}
        </div>
      )}
      {photos.some((photo) => photo.illustration) && <figcaption>Ảnh minh họa</figcaption>}
    </figure>
  );
}

export function ShadeComparison({ product, shades }) {
  const slider = useRef(null);
  const reduced = useReducedMotion();
  const current = shades.findIndex(({ slug }) => slug === product.slug);
  const [index, setIndex] = useState(current);

  useEffect(() => {
    slider.current?.slideTo(current);
  }, [current]);

  return (
    <section className="detail-compare">
      <div className="store-section-heading">
        <div aria-live="polite">
          <h2 className="store-heading">Sắc {shades[index].name.toLowerCase()}</h2>
          {current === index ? <span>Đang chọn</span> : (
            <Link className="store-text-link" to={`/san-pham/${shades[index].slug}`}>Chọn màu này</Link>
          )}
        </div>
        <div className="flex gap-2">
          <button className="store-circle" type="button" aria-label="Tông trước" onClick={() => slider.current.slidePrev()}>←</button>
          <button className="store-circle" type="button" aria-label="Tông tiếp theo" onClick={() => slider.current.slideNext()}>→</button>
        </div>
      </div>
      <Swiper modules={[A11y]} initialSlide={current} speed={reduced ? 0 : 500} spaceBetween={20} rewind grabCursor
        onSwiper={(instance) => { slider.current = instance; }}
        onSlideChange={(instance) => setIndex(instance.activeIndex)}>
        {shades.map((shade) => (
          <SwiperSlide key={shade.slug}>
            <div className="detail-triptych">
              {productGallery(shade.product).slice(0, 3).map(({ url, alt }, i) => (
                <img key={url + i} loading="lazy" src={url} alt={alt ?? shade.name} />
              ))}
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}
