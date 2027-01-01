import { useRef, useState } from 'react';
import useReducedMotion from '../../../hooks/useReducedMotion';
import Button from '../../../components/ui/Button';

export default function HeroBanner() {
  const video = useRef(null);
  const [playing, setPlaying] = useState(false);
  const reducedMotion = useReducedMotion();

  function toggleVideo() {
    if (playing) video.current.pause();
    else video.current.play().catch(() => setPlaying(false));
  }

  return (
    <section className="store-wrap store-hero" aria-labelledby="store-hero-title">
      <div className="store-hero-image store-zoom">
        {reducedMotion ? (
          <img src="/storefront/skin-quiz.webp" alt="Thoa kem dưỡng lên má" />
        ) : (
          <video ref={video} muted playsInline autoPlay loop poster="/storefront/skin-quiz.webp"
            src="/storefront/daylight.mp4" aria-label="Thoa kem dưỡng dưới nắng sớm"
            onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
        )}
      </div>
      {!reducedMotion && (
        <button className="store-circle store-video-toggle" type="button" onClick={toggleVideo}
          aria-label={playing ? 'Tạm dừng video' : 'Phát video'}>{playing ? 'Ⅱ' : '▶'}</button>
      )}
      <div className="store-hero-copy">
        <p>Bộ sưu tập dưỡng ẩm</p>
        <h1 id="store-hero-title">Căng mướt<br />mỗi ngày.</h1>
        <Button to="/san-pham?concern=dehydration">Khám phá ngay <span aria-hidden="true">↗</span></Button>
      </div>
    </section>
  );
}
