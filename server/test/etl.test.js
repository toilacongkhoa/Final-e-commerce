import { expect, test, vi } from 'vitest';
import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { aggregateSales } from '../src/jobs/sales.js';
import { refreshAnalytics } from '../src/jobs/etl.js';
import { prisma } from '../src/lib/prisma.js';
import router from '../src/modules/analytics/analytics.routes.js';

const item = (productId, categoryId) => ({
  productId, qty: 1, unitPrice: 100, unitCost: 40, product: { categoryId, concerns: ['acne', 'pores'] },
});
const order = {
  userId: 1, user: { skinType: 'OILY' }, utmSource: 'google',
  createdAt: new Date('2026-06-30T17:01:00Z'), paidAt: null, total: 287,
  voucher: { kol: { id: 7, commissionRate: 0.08 } },
  items: [item(1, 4), item(2, 4), item(3, 5)],
};

test('Một đơn nhiều danh mục chỉ tính một lần và phân bổ đủ từng đồng', () => {
  const result = aggregateSales([order]);
  expect(result.aggDailySales).toHaveLength(3);
  expect(result.aggDailySales[0]).toMatchObject({
    date: new Date('2026-07-01'), categoryId: 0, orderCount: 1, unitsSold: 3, revenue: 287, cost: 120,
  });
  expect(result.aggDailySales[1]).toMatchObject({ categoryId: 4, orderCount: 1, unitsSold: 2 });
  for (const all of [true, false]) {
    const rows = result.aggSalesBySkinConcern.filter((r) => (r.categoryId === 0) === all);
    expect(rows.reduce((sum, r) => sum + r.revenue, 0)).toBe(287);
    expect(rows.every((r) => [47, 48].includes(r.revenue))).toBe(true);
  }
  expect(result.aggKolPerformance).toHaveLength(0);
});

test('Giữ ngày mua đầu tiên và chỉ tính hoa hồng cho đơn đã thu tiền', () => {
  const next = new Date('2026-08-01');
  const result = aggregateSales([order, { ...order, createdAt: next, paidAt: next }]);
  expect(result.aggKolPerformance[0]).toMatchObject({ orderCount: 1, commission: 23, revenue: 287 });
  expect(result.aggCustomerOrders.at(-1).firstOrderDate).toEqual(new Date('2026-07-01'));
});

test('Hai yêu cầu đồng thời dùng chung một lần chạy và có thể thử lại sau lỗi', async () => {
  const db = { $transaction: vi.fn().mockRejectedValueOnce(new Error('rollback')).mockResolvedValueOnce({}) };
  const job = refreshAnalytics(db);
  expect(refreshAnalytics(db)).toBe(job);
  await expect(job).rejects.toThrow('rollback');
  await expect(refreshAnalytics(db)).resolves.toEqual({});
  expect(db.$transaction).toHaveBeenCalledTimes(2);
});

test('API refresh giới hạn quyền theo router analytics', async () => {
  const app = express();
  app.use(router);
  app.use((err, req, res, next) => res.sendStatus(err.status || 500));
  const run = vi.spyOn(prisma, '$transaction').mockResolvedValue({ aggDailySales: 1 });
  const account = vi.spyOn(prisma.user, 'findUnique');
  try {
    await request(app).post('/refresh').expect(401);
    for (const role of ['CUSTOMER', 'ADMIN', 'STAFF']) {
      account.mockResolvedValue({ role, lockedUntil: null });
      const token = jwt.sign({ sub: '1', role }, process.env.JWT_ACCESS_SECRET);
      await request(app).post('/refresh').set('Authorization', 'Bearer ' + token)
        .expect(role === 'CUSTOMER' ? 403 : 200);
    }
    expect(run).toHaveBeenCalledTimes(2);
  } finally {
    run.mockRestore();
    account.mockRestore();
  }
});
