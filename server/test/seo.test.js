import { fileURLToPath } from 'node:url';
import { afterEach, expect, test, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import { env } from '../src/config/env.js';
import { prisma } from '../src/lib/prisma.js';
import { seoRoutes, serveSpa } from '../src/middlewares/seo.js';
import { ingredientsRouter } from '../src/modules/ingredients/ingredients.routes.js';

const app = express();
app.use('/api/ingredients', ingredientsRouter);
app.use(seoRoutes(), serveSpa(fileURLToPath(new URL('../../client/', import.meta.url))));
app.use((err, req, res, next) => res.sendStatus(err.status || 500));
const origin = new URL(env.APP_URL).origin;
const category = { slug: 'serum', name: 'Serum' };
const ingredient = { slug: 'niacinamide', name: 'Niacinamide', function: 'Làm sáng', description: 'Vitamin B3' };
const schemas = (html) => [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/g)]
  .map((match) => JSON.parse(match[1]));

afterEach(() => vi.restoreAllMocks());

test('Sản phẩm dùng ảnh cửa hàng, giá bán hiện tại và JSON-LD không thoát khỏi thẻ script', async () => {
  const description = 'Dưỡng ẩm $& </script><script>alert(1)</script>';
  const find = vi.spyOn(prisma.product, 'findFirst').mockResolvedValue({
    slug: 'test', name: 'A & B', brand: { name: 'Test' }, category, description,
    price: 250000, salePrice: 200000, stock: 0, images: [{ url: 'https://picsum.photos/123' }],
  });
  const { text } = await request(app).get('/san-pham/test?utm_source=email').expect(200);
  expect(find.mock.calls[0][0].where).toEqual({ slug: 'test', status: 'ACTIVE' });
  expect(text).toContain('<title>A &amp; B | Test | GlowLab</title>');
  expect(text).not.toMatch(/picsum|<script>alert|utm_source|<!--app-head-->/);
  expect(schemas(text)).toMatchObject([
    { '@type': 'Product', image: origin + '/storefront/serum.webp', description,
      offers: { price: 200000, priceCurrency: 'VND', availability: 'https://schema.org/OutOfStock' } },
    { '@type': 'BreadcrumbList' },
  ]);
});

test('Danh mục phân trang giữ số trang, bỏ tham số chiến dịch, không lập chỉ mục bộ lọc', async () => {
  vi.spyOn(prisma.category, 'findUnique').mockResolvedValue(category);
  vi.spyOn(prisma.product, 'count').mockResolvedValue(30);
  const { text } = await request(app).get('/danh-muc/serum/?page=2&utm_campaign=new').expect(200);
  expect(text).toContain('rel="canonical" href="' + origin + '/danh-muc/serum?page=2"');
  expect(schemas(text)[0]).toMatchObject({ '@type': 'CollectionPage', name: 'Serum – Trang 2' });
  await request(app).get('/san-pham?page=3').expect(404);
  for (const query of ['q=serum', 'skin=DRY', 'sort=rating', 'concern=acne']) {
    const res = await request(app).get('/san-pham?' + query).expect(200);
    expect(res.text).toContain('noindex');
  }
});

test('Thành phần có địa chỉ độc lập và liên kết từ sản phẩm cùng trỏ về địa chỉ đó', async () => {
  vi.spyOn(prisma.ingredient, 'findUnique').mockResolvedValue(ingredient);
  const { text } = await request(app).get('/thanh-phan/niacinamide?san-pham=goi-y').expect(200);
  expect(text).toContain('rel="canonical" href="' + origin + '/thanh-phan/niacinamide"');
  expect(text).toContain('property="og:type" content="article"');
  expect(schemas(text)[0]).toMatchObject({ '@type': 'Article', mainEntityOfPage: origin + '/thanh-phan/niacinamide' });
});

test('Từ điển vẫn đọc được khi chưa có sản phẩm đang bán', async () => {
  const find = vi.spyOn(prisma.ingredient, 'findUnique').mockResolvedValueOnce({ ...ingredient, products: [] }).mockResolvedValue(null);
  const res = await request(app).get('/api/ingredients/niacinamide').expect(200);
  expect(res.body).toMatchObject({ ...ingredient, products: [] });
  expect(find.mock.calls[0][0].select.products.where).toEqual({ product: { status: 'ACTIVE' } });
  await request(app).get('/api/ingredients/unknown').expect(404);
});

test('Trang riêng tư không đưa mã đơn và tham số xác minh vào meta', async () => {
  for (const path of ['/verify/abc?key=test-token', '/don-hang/abc', '/gio-hang', '/tai-khoan', '/thanh-toan/ket-qua', '/admin/users', '/dang-nhap']) {
    const { text } = await request(app).get(path).expect(200);
    expect(text).toContain('noindex');
    expect(text).not.toMatch(/abc|test-token|canonical|og:url|application\/ld\+json/);
  }
});

test('Đường dẫn sai trả HTML 404 cùng giao diện React', async () => {
  vi.spyOn(prisma.product, 'findFirst').mockResolvedValue(null);
  vi.spyOn(prisma.ingredient, 'findUnique').mockResolvedValue(null);
  vi.spyOn(prisma.category, 'findUnique').mockResolvedValue(null);
  vi.spyOn(prisma.product, 'count').mockResolvedValue(0);
  for (const path of ['/khong-co', '/san-pham/an', '/thanh-phan/sai', '/danh-muc/sai', '/san-pham/%ff']) {
    const { text } = await request(app).get(path).expect(404);
    expect(text).toContain('noindex');
    expect(text).toContain('id="root"');
  }
});

test('Sitemap chỉ đưa các URL công khai vào và robots.txt trỏ tới sitemap', async () => {
  const find = vi.spyOn(prisma.product, 'findMany').mockResolvedValue([{ slug: 'duong-am' }]);
  vi.spyOn(prisma.category, 'findMany').mockResolvedValue([category]);
  vi.spyOn(prisma.ingredient, 'findMany').mockResolvedValue([ingredient]);
  const { text } = await request(app).get('/sitemap.xml').expect(200);
  expect(find.mock.calls[0][0].where).toEqual({ status: 'ACTIVE' });
  for (const path of ['/san-pham', '/san-pham/duong-am', '/danh-muc/serum', '/thanh-phan/niacinamide', '/faq', '/skin-quiz']) {
    expect(text).toContain('<loc>' + origin + path + '</loc>');
  }
  expect(text).not.toMatch(/admin|gio-hang|thanh-toan|tai-khoan|verify/);
  const robots = await request(app).get('/robots.txt').expect(200);
  expect(robots.text).toContain('Sitemap: ' + origin + '/sitemap.xml');
});
