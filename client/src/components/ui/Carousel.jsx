import { useRef } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { A11y } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/a11y';
import useReducedMotion from '../../hooks/useReducedMotion';
import './Carousel.css';

export default function Carousel({ items, renderItem, label, heading, link, className, loading = false, slideKey }) {
  const slider = useRef(null);
  const cursor = useRef(null);
  const indicator = useRef(null);
  const reduced = useReducedMotion();

  function followPointer(event) {
    if (event.pointerType !== 'mouse' || reduced) return;
    const rect = event.currentTarget.getBoundingClientRect();
    cursor.current.style.transform = `translate3d(${event.clientX - rect.left}px, ${event.clientY - rect.top}px, 0)`;
  }

  return (
    <div className={`store-carousel ${className}`} aria-busy={loading}>
      <div className="store-section-heading">
        {heading}
        <div className="store-rail-actions flex items-center gap-[9px]">
          {link}
          {items.length > 1 && <>
            <button className="store-circle" disabled={loading} type="button" aria-label={label + ' trước'} onClick={() => slider.current.slidePrev()}>←</button>
            <button className="store-circle" disabled={loading} type="button" aria-label={label + ' tiếp theo'} onClick={() => slider.current.slideNext()}>→</button>
          </>}
        </div>
      </div>
      <div className="store-rail" onPointerMove={followPointer}>
        <Swiper key={loading ? 'loading' : slideKey} enabled={!loading} modules={loading ? [] : [A11y]}
          slidesPerView="auto" spaceBetween={16} speed={reduced ? 0 : 300}
          rewind watchSlidesProgress onSwiper={(swiper) => { slider.current = swiper; }}
          onProgress={(_, value) => {
            if (indicator.current) indicator.current.style.transform = `translateX(${Math.max(0, Math.min(value, 1)) * 300}%)`;
          }}
          a11y={{ slideLabelMessage: '{{index}} / {{slidesLength}}' }}>
          {items.map((item) => (
            <SwiperSlide key={item.id}>{renderItem(item)}</SwiperSlide>
          ))}
        </Swiper>
        <span ref={cursor} className="store-swipe" aria-hidden="true">Kéo ↔</span>
      </div>
      {items.length > 1 && <div className="store-progress" aria-hidden="true">
        <span ref={indicator} />
      </div>}
    </div>
  );
}
