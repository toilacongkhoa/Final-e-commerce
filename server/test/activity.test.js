import { test, expect } from 'vitest';
import { generateCustomers } from '../prisma/seed/generate.js';
import { PRODUCTS } from '../prisma/seed/catalog.js';
import { seedActivity } from '../prisma/seed/activity.js';
import { seedMarketing } from '../prisma/seed/simulation.js';

test('Seed 800 đơn và 60.000 sự kiện theo giờ Việt Nam', async () => {
  const users = generateCustomers().map((u, i) => ({ ...u, id: i + 101, addresses: [u.addresses.create] }));
  const products = PRODUCTS.map(([name, , , price, skinTypes, concerns], i) => ({
    id: i + 51, name, price, skinTypes, concerns, costPrice: price / 2,
    slug: 'sp-' + i, barcode: String(i), salePrice: i % 3 ? null : price * 0.85,
  }));
  const orders = new Map();
  const events = [];
  let id = 0;
  const bulk = () => ({ createMany: async function ({ data }) { this.rows = data; } });
  const prisma = {
    user: { findMany: async () => users },
    product: { findMany: async () => products },
    order: { create: async ({ data }) => {
      const id = orders.size + 901;
      orders.set(id, data);
      return { id, ...data };
    } },
    event: { createMany: async ({ data }) => events.push(...data) },
    kol: { create: async ({ data }) => ({ ...data, id: ++id }) },
    voucher: { create: async ({ data }) => ({ ...data, id: ++id, usedCount: 0 }), update: async () => {} },
    payment: bulk(), quizResult: bulk(), loginAttempt: bulk(),
  };
  const vouchers = await seedMarketing(prisma);
  await seedActivity(prisma, vouchers);
  expect(vouchers).toHaveLength(15);
  expect(prisma.quizResult.rows).toHaveLength(1500);
  expect(events.filter((e) => e.eventName === 'quiz_complete')).toHaveLength(1500);
  expect(prisma.payment.rows).toHaveLength(850);
  expect(prisma.payment.rows.filter((p) => p.status === 'FAILED')).toHaveLength(34);
  expect(prisma.loginAttempt.rows).toHaveLength(5000);
  const rows = [...orders.values()];
  expect(rows).toHaveLength(800);
  expect(new Set(rows.map((o) => o.code)).size).toBe(800);
  expect(events).toHaveLength(60000);
  const start = Date.parse('2026-06-21T00:00:00+07:00');
  const end = Date.parse('2026-12-21T00:00:00+07:00');
  const valid = (r) => r.createdAt >= start && r.createdAt < end &&
    (!r.userId || users[r.userId - 101].createdAt <= r.createdAt);
  expect(rows.every(valid)).toBe(true);
  expect(events.every(valid)).toBe(true);
  const days = Object.groupBy(rows, (o) => new Date(+o.createdAt + 7 * 3600000).toISOString().slice(5, 10));
  expect(Object.keys(days)).toHaveLength(183);
  for (const date of ['07-07', '09-09', '10-10', '11-11', '12-12']) {
    expect(days[date].length).toBeGreaterThan(800 / 183);
  }
  for (const o of rows) {
    expect(o.items.create.reduce((sum, item) => sum + item.unitPrice * item.qty, 0)).toBe(o.subtotal);
    expect(o.total).toBe(o.subtotal - o.discount);
  }
  const purchases = events.filter((e) => e.eventName === 'purchase');
  expect(purchases).toHaveLength(rows.filter((o) => o.paidAt).length);
  expect(new Set(purchases.map((e) => e.props.order_id)).size).toBe(purchases.length);
  for (const e of purchases) {
    const order = orders.get(e.props.order_id);
    expect([e.userId, e.props.total, e.createdAt]).toEqual([order.userId, order.total, order.paidAt]);
  }
  for (const voucher of vouchers) {
    expect(voucher.usedCount).toBe(rows.filter((o) => o.voucherId === voucher.id && !o.cancelledAt).length);
  }
});
