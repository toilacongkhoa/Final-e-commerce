import fs from 'node:fs';
import path from 'node:path';
import express, { Router } from 'express';
import { env, isProd } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { ah } from '../lib/httpError.js';
import { findIngredient, listIngredients } from '../modules/ingredients/ingredients.routes.js';
import { categoryFilter, findCategory } from '../modules/products/category.js';
import { metaTags, pageHead, publicPaths, serializeLd } from '../../../shared/seo.mjs';

const origin = new URL(env.APP_URL).origin;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// data-rh cho phép Helmet thay thế đúng các thẻ này khi điều hướng nội bộ.
function headTags(head) {
  return [
    `<meta name="glowlab-origin" content="${esc(origin)}">`,
    `<title>${esc(head.title)}</title>`,
    ...metaTags(head).map(({ name, property, content }) =>
      `<meta ${name ? 'name' : 'property'}="${name || property}" content="${esc(content)}" data-rh="true">`),
    head.url && `<link rel="canonical" href="${esc(head.url)}" data-rh="true">`,
    ...(head.ld ?? []).map((item) => `<script type="application/ld+json" data-rh="true">${serializeLd(item)}</script>`),
  ].filter(Boolean).join('\n    ');
}

async function pageData(pathname) {
  const match = pathname.match(/^\/(san-pham|danh-muc|thanh-phan)\/([^/]+)$/);
  if (!match && pathname !== '/san-pham') return {};
  let slug;
  if (match) {
    try { slug = decodeURIComponent(match[2]); } catch { return { missing: true }; }
    if (!slug || slug.includes('/')) return { missing: true };
  }
  if (match?.[1] === 'san-pham') {
    const product = await prisma.product.findFirst({
      where: { slug, status: 'ACTIVE' },
      select: {
        name: true, slug: true, sku: true, barcode: true, description: true,
        price: true, salePrice: true, stock: true, ratingAvg: true, ratingCount: true,
        brand: { select: { name: true } }, category: { select: { name: true, slug: true } },
        images: { select: { url: true }, orderBy: { sortOrder: 'asc' } },
      },
    });
    return { product };
  }
  if (match?.[1] === 'thanh-phan') return { ingredient: await findIngredient(slug) };
  const [category, total] = await Promise.all([
    slug ? findCategory(slug) : undefined,
    prisma.product.count({ where: { status: 'ACTIVE', ...categoryFilter(slug) } }),
  ]);
  return { category, total };
}

export function seoRoutes() {
  const router = Router();
  router.get('/robots.txt', (_req, res) => {
    // Cho phép đọc thẻ noindex trên các trang HTML riêng tư.
    res.type('text/plain').send(`User-agent: *\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`);
  });

  router.get('/sitemap.xml', ah(async (_req, res) => {
    const active = { some: { status: 'ACTIVE' } };
    const [products, categories, ingredients] = await Promise.all([
      prisma.product.findMany({ where: { status: 'ACTIVE' }, select: { slug: true } }),
      prisma.category.findMany({
        where: { OR: [{ products: active }, { children: { some: { products: active } } }] },
        select: { slug: true },
      }),
      listIngredients(),
    ]);
    const paths = [
      ...publicPaths.filter((p) => p !== '/san-pham' || products.length),
      ...categories.map((c) => '/danh-muc/' + c.slug),
      ...products.map((p) => '/san-pham/' + p.slug),
      ...ingredients.map((i) => '/thanh-phan/' + i.slug),
    ];
    const entries = paths.map((p) => `  <url><loc>${esc(origin + p)}</loc></url>`).join('\n');
    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`,
    );
  }));
  return router;
}

export function serveSpa(distDir) {
  const router = Router();
  const indexPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexPath)) return router;
  const template = isProd ? fs.readFileSync(indexPath, 'utf-8') : null;
  router.get('/index.html', (_req, res) => res.redirect(301, '/'));
  router.use(express.static(distDir, { index: false, maxAge: '7d' }));
  router.get(/^\/(?!api\/).*/, ah(async (req, res) => {
    const pathname = req.path.replace(/\/+$/, '').toLowerCase() || '/';
    const params = new URLSearchParams(req.originalUrl.split('?')[1]);
    const head = pageHead(origin, pathname, params, await pageData(pathname));
    const html = template ?? await fs.promises.readFile(indexPath, 'utf-8');
    res.status(head.status).type('html').send(html.replace('<!--app-head-->', () => headTags(head)));
  }));
  return router;
}
