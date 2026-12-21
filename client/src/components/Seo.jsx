// Cập nhật meta khi điều hướng trong SPA. Lần tải đầu, server đã chèn sẵn (server/src/middlewares/seo.js).
import { Helmet } from 'react-helmet-async';

export default function Seo({ title, description, jsonLd }) {
  const full = title ? `${title} | GlowLab` : 'GlowLab | Mỹ phẩm theo loại da';
  return (
    <Helmet>
      <title>{full}</title>
      {description && <meta name="description" content={description} />}
      <meta property="og:title" content={full} />
      {description && <meta property="og:description" content={description} />}
      {jsonLd && <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>}
    </Helmet>
  );
}
