// Chủ sở hữu: SV2 (nội dung SEO) + SV1 (middleware).
// SPA không có SSR, nên khi trả index.html cho các trang công khai, server chèn sẵn
// title, meta description, Open Graph, canonical và JSON-LD vào chỗ <!--app-head-->.
import fs from 'node:fs';
import path from 'node:path';
import express, { Router } from 'express';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { ah } from '../lib/httpError.js';

const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// JSON-LD nằm trong <script>, chặn chuỗi "</script>" thoát ra ngoài
const jsonLd = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

const headTags = ({ title, description, url, image, type = 'website', ld = [] }) => [
  `<title>${esc(title)}</title>`,
  `<meta name="description" content="${esc(description)}">`,
  `<link rel="canonical" href="${esc(url)}">`,
  `<meta property="og:type" content="${type}">`,
  `<meta property="og:title" content="${esc(title)}">`,
  `<meta property="og:description" content="${esc(description)}">`,
  `<meta property="og:url" content="${esc(url)}">`,
  image ? `<meta property="og:image" content="${esc(image)}">` : '',
  `<meta name="twitter:card" content="summary_large_image">`,
  ...ld.map(jsonLd),
].filter(Boolean).join('\n    ');

const SITE = 'GlowLab';
const DEFAULT_DESC = 'Mỹ phẩm chính hãng, chăm sóc da theo loại da với Skin Quiz miễn phí.';

async function productHead(slug) {
  const p = await prisma.product.findFirst({
    where: { slug, status: 'ACTIVE' },
    include: { brand: true, category: true, images: { take: 1, orderBy: { sortOrder: 'asc' } } },
  });
  if (!p) return null;
  const url = `${env.APP_URL}/san-pham/${p.slug}`;
  const image = p.images[0]?.url ? new URL(p.images[0].url, env.APP_URL).href : undefined;
  return {
    title: `${p.name} | ${p.brand.name} | ${SITE}`,
    description: p.description.slice(0, 155),
    url, image, type: 'product',
    ld: [
      {
        '@context': 'https://schema.org', '@type': 'Product', name: p.name, sku: p.sku, gtin13: p.barcode,
        image, description: p.description, brand: { '@type': 'Brand', name: p.brand.name },
        offers: { '@type': 'Offer', priceCurrency: 'VND', price: p.salePrice ?? p.price, url,
          availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' },
        ...(p.ratingCount > 0 && { aggregateRating: { '@type': 'AggregateRating', ratingValue: p.ratingAvg.toFixed(1), reviewCount: p.ratingCount } }),
      },
      {
        '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: env.APP_URL },
          { '@type': 'ListItem', position: 2, name: p.category.name, item: `${env.APP_URL}/danh-muc/${p.category.slug}` },
          { '@type': 'ListItem', position: 3, name: p.name, item: url },
        ],
      },
    ],
  };
}

// TODO(SV2/SV1, tuần 4): thêm categoryHead, ingredientHead (JSON-LD Article) theo mẫu productHead
const RESOLVERS = [
  [/^\/san-pham\/([\w-]+)$/, productHead],
];

export function seoRoutes() {
  const router = Router();

  router.get('/robots.txt', (_req, res) => {
    res.type('text/plain').send(`User-agent: *\nDisallow: /admin\nDisallow: /api/\nDisallow: /gio-hang\nDisallow: /thanh-toan\nSitemap: ${env.APP_URL}/sitemap.xml\n`);
  });

  router.get('/sitemap.xml', ah(async (_req, res) => {
    const [products, categories] = await Promise.all([
      prisma.product.findMany({ where: { status: 'ACTIVE' }, select: { slug: true, createdAt: true } }),
      prisma.category.findMany({ select: { slug: true } }),
    ]);
    // TODO(SV2): thêm /thanh-phan/:slug khi có trang thành phần
    const urls = [
      { loc: `${env.APP_URL}/`, priority: '1.0' },
      { loc: `${env.APP_URL}/skin-quiz`, priority: '0.9' },
      ...categories.map((c) => ({ loc: `${env.APP_URL}/danh-muc/${c.slug}`, priority: '0.8' })),
      ...products.map((p) => ({ loc: `${env.APP_URL}/san-pham/${p.slug}`, lastmod: p.createdAt.toISOString().slice(0, 10), priority: '0.7' })),
    ];
    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
        .map((u) => `  <url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}<priority>${u.priority}</priority></url>`)
        .join('\n')}\n</urlset>\n`,
    );
  }));

  return router;
}

// Chỉ dùng khi chạy bản build (production / Docker): phục vụ client/dist + chèn meta
export function serveSpa(distDir) {
  const router = Router();
  const indexPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexPath)) return router;
  const template = fs.readFileSync(indexPath, 'utf-8');

  router.use(express.static(distDir, { index: false, maxAge: '7d' }));
  router.get(/^\/(?!api\/).*/, ah(async (req, res) => {
    let head = null;
    for (const [re, resolve] of RESOLVERS) {
      const m = req.path.match(re);
      if (m) { head = await resolve(m[1]); break; }
    }
    head ??= { title: `${SITE} | Mỹ phẩm theo loại da`, description: DEFAULT_DESC, url: `${env.APP_URL}${req.path}` };
    res.type('html').send(template.replace('<!--app-head-->', headTags(head)));
  }));
  return router;
}
