import { useLayoutEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import { metaTags, pageHead, serializeLd } from '../../../shared/seo.mjs';

const origin = document.querySelector('meta[name="glowlab-origin"]')?.content || window.location.origin;

export default function Seo(props) {
  const { pathname, search } = useLocation();
  // Helmet đăng ký ngay trong render. Chờ React gỡ trang cũ để không trộn hai bộ thẻ.
  const [mounted, setMounted] = useState(false);
  useLayoutEffect(() => { setMounted(true); }, []);
  if (!mounted) return null;
  const head = pageHead(origin, pathname, new URLSearchParams(search), props);
  return (
    <Helmet
      title={head.title}
      meta={metaTags(head)}
      link={head.url ? [{ rel: 'canonical', href: head.url }] : []}
      script={(head.ld ?? []).map((entry) => ({ type: 'application/ld+json', innerHTML: serializeLd(entry) }))}
    />
  );
}
