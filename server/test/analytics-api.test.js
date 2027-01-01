import { afterEach, expect, test, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { prisma } from '../src/lib/prisma.js';
import router from '../src/modules/analytics/analytics.routes.js';
import { aggregateSales } from '../src/jobs/sales.js';

const app = express();
app.use('/api/analytics', router);
app.use((error, req, res, next) => res.sendStatus(error.status || 500));
function get(path, role = 'STAFF') {
  vi.spyOn(prisma.user, 'findUnique').mockResolvedValue({ role, lockedUntil: null });
  const token = jwt.sign({ sub: '1', role }, process.env.JWT_ACCESS_SECRET);
  return request(app).get('/api/analytics/' + path).set('Authorization', 'Bearer ' + token);
}

afterEach(() => vi.restoreAllMocks());

test('Kiểm tra quyền và bộ lọc trước khi đọc báo cáo', async () => {
  for (const path of ['kpi', 'sales-trend', 'funnel']) {
    await request(app).get('/api/analytics/' + path).expect(401);
    await get(path, 'CUSTOMER').expect(403);
    await get(path).query({ from: '2026-02-30' }).expect(400);
    await get(path).query({ from: '2026-12-01', to: '2026-11-30' }).expect(400);
    await get(path).query({ skin: 'invalid' }).expect(400);
  }
  await get('sales-trend').query({ interval: 'year' }).expect(400);
});

test('KPI tính khách mua lặp lại trong kỳ và so với kỳ trước cùng độ dài', async () => {
  const groupBy = vi.fn().mockResolvedValueOnce([
    { userId: 1, _sum: { orderCount: 2, revenue: 500n } },
    { userId: 2, _sum: { orderCount: 1, revenue: 100n } },
  ]).mockResolvedValueOnce([]);
  const aggregate = vi.fn().mockResolvedValueOnce({ _sum: { pageViews: 10 } })
    .mockResolvedValueOnce({ _sum: { pageViews: null } });
  vi.spyOn(prisma, '$transaction').mockImplementation((fn) =>
    fn({ aggCustomerOrders: { groupBy }, aggFunnelDaily: { aggregate } }));
  const { body } = await get('kpi', 'ADMIN').query({ from: '2026-07-01', to: '2026-07-02' }).expect(200);
  expect(body).toMatchObject({ orders: 3, revenue: 600, aov: 200, customers: 2, repeatPurchaseRate: 0.5,
    conversionRate: 0.3, previous: { orders: 0, conversionRate: 0, repeatPurchaseRate: 0 } });
  expect(groupBy.mock.calls[1][0].where.date).toEqual({ gte: new Date('2026-06-29'), lte: new Date('2026-06-30') });
});

test('Tuần bắt đầu thứ Hai, bộ lọc dùng ngày Việt Nam và slug danh mục', async () => {
  vi.spyOn(prisma.category, 'findUnique').mockResolvedValue({ id: 6 });
  const sales = vi.spyOn(prisma.aggDailySales, 'groupBy').mockResolvedValue(
    ['2026-06-21', '2026-06-22', '2026-06-23'].map((d) =>
      ({ date: new Date(d), _sum: { revenue: 500n, orderCount: 1 } })));
  const { body } = await get('sales-trend').query({ from: '2026-06-20T17:00:00Z', to: '2026-06-23',
    category: 'serum', channel: 'TikTok', skin: 'OILY', interval: 'week' }).expect(200);
  expect(sales.mock.calls[0][0].where).toEqual({ categoryId: 6, utmSource: 'tiktok', skinType: 'OILY',
    date: { gte: new Date('2026-06-21'), lte: new Date('2026-06-23') } });
  expect(body).toEqual([{ date: '2026-06-15', revenue: 500, orders: 1 },
    { date: '2026-06-22', revenue: 1000, orders: 2 }]);
});

test('Phễu trả về cả nhóm không có phiên', async () => {
  vi.spyOn(prisma.aggFunnelDaily, 'groupBy').mockResolvedValue([{ tookQuiz: true, _sum: {
    pageViews: 10, productViews: 9, quizStarts: 10, quizCompletions: 10, addToCarts: 5, checkouts: 4, purchases: 2,
  } }]);
  const { body } = await get('funnel').expect(200);
  expect(body.total).toEqual(body.withQuiz);
  expect(body.total.purchaseRate).toBe(0.2);
  expect(body.withoutQuiz.purchaseRate).toBe(0);
});

test('Hai danh mục con cùng cha chỉ tính một đơn ở cấp cha', () => {
  const items = [3, 4].map((categoryId) => ({
    productId: categoryId, qty: 1, unitPrice: 100, unitCost: 50,
    product: { categoryId, category: { parentId: 1 }, concerns: ['acne'] },
  }));
  const result = aggregateSales([{ items, total: 200, user: {}, userId: 1, createdAt: new Date() }]);
  expect(result.aggDailySales.find((row) => row.categoryId === 1)).toMatchObject({ orderCount: 1, revenue: 200 });
});
