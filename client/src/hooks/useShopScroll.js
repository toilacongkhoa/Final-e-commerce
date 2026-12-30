import { useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { shadeGroupFor } from '../lib/catalog';

// Khi tải lại dữ liệu, trang có thể chưa đủ cao để quay về vị trí cũ.
function restorePosition(y) {
  window.scrollTo(0, y);
  if (window.scrollY >= y - 1) return;

  const observer = new ResizeObserver(() => {
    window.scrollTo(0, y);
    if (window.scrollY >= y - 1) stop();
  });
  const timer = setTimeout(stop, 5000);
  const events = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
  function stop() {
    clearTimeout(timer);
    observer.disconnect();
    events.forEach((type) => window.removeEventListener(type, stop));
  }
  events.forEach((type) => window.addEventListener(type, stop, { passive: true }));
  observer.observe(document.body);
  return stop;
}

export default function useShopScroll(slug) {
  const { key, state } = useLocation();
  const navigation = useNavigationType();
  const positions = useRef(new Map());
  const previousSlug = useRef(null);

  useLayoutEffect(() => {
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => { window.history.scrollRestoration = previous; };
  }, []);

  useLayoutEffect(() => {
    const saved = positions.current;
    const changingShade = shadeGroupFor(slug)?.some((shade) => shade.slug === previousSlug.current);
    previousSlug.current = slug;
    let cancel;
    if (navigation === 'POP' && saved.has(key)) {
      cancel = restorePosition(saved.get(key));
    } else if (state?.showResults) {
      const toolbar = document.querySelector('.store-catalog-toolbar');
      toolbar?.scrollIntoView({ block: 'start' });
      if (state.showResults === 'page') toolbar?.focus({ preventScroll: true });
    } else if (!changingShade) {
      window.scrollTo(0, 0);
    }

    let y = window.scrollY;
    function remember() { y = window.scrollY; }
    window.addEventListener('scroll', remember, { passive: true });
    return () => {
      cancel?.();
      window.removeEventListener('scroll', remember);
      saved.set(key, y);
      if (saved.size > 100) saved.delete(saved.keys().next().value);
    };
  }, [key, navigation, slug, state]);
}
