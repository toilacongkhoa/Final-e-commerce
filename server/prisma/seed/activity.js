import { Faker, vi } from '@faker-js/faker';
import { makeQuiz, seedLogins, seedPayments } from './simulation.js';

const start = Date.parse('2026-06-21T00:00:00+07:00');
const end = Date.parse('2026-12-21T00:00:00+07:00');
const day = 86400000;
const minute = 60000;
const saleDays = [7, 9, 10, 11, 12].map((m) =>
  Date.parse(`2026-${String(m).padStart(2, '0')}-${String(m).padStart(2, '0')}T00:00:00+07:00`));
const channels = [
  ['direct', 'none', null, null],
  ['google', 'organic', null, 'https://www.google.com/'],
  ['facebook', 'social', 'glowlab_skin', 'https://www.facebook.com/'],
  ['instagram', 'social', 'daily_routine', 'https://www.instagram.com/'],
];

async function createOrder(prisma, faker, {
  number, user, items, subtotal, discount, total, time, utm, voucherId,
}) {
  const address = user.addresses[0];
  const paymentMethod = faker.number.int({ min: 1, max: 100 }) <= 65 ? 'VNPAY' : 'COD';
  const cancelled = faker.number.int({ min: 1, max: 100 }) <= 8;
  const delivery = time + faker.number.int({ min: 2, max: 5 }) * day;
  const completed = !cancelled && delivery < end;
  const paidAt = cancelled ? null : paymentMethod === 'VNPAY' ? new Date(time + minute) : completed ? new Date(delivery) : null;
  const status = cancelled ? 'CANCELLED' : completed ? 'COMPLETED' : time + day < end ? 'SHIPPING' : paidAt ? 'PAID' : 'PENDING';
  return prisma.order.create({ data: {
    code: `GL-2026-${String(number).padStart(4, '0')}`, userId: user.id, status,
    subtotal, discount, total, voucherId, paymentMethod,
    receiverName: user.fullName, phone: user.phone, province: address.province,
    addressLine: [address.line, address.ward, address.district].join(', '),
    ...utm, createdAt: new Date(time), paidAt, completedAt: completed ? new Date(delivery) : null,
    cancelledAt: cancelled ? new Date(time + 10 * minute) : null, items: { create: items },
  } });
}

export async function seedActivity(prisma, vouchers) {
  const faker = new Faker({ locale: vi });
  faker.seed(20261220);
  const pick = (items) => faker.helpers.arrayElement(items);
  const chance = (percent) => faker.number.int({ min: 1, max: 100 }) <= percent;
  const products = await prisma.product.findMany({ orderBy: { sku: 'asc' } });
  const customers = await prisma.user.findMany({
    where: { role: 'CUSTOMER' }, include: { addresses: { where: { isDefault: true } } },
    orderBy: { email: 'asc' },
  });
  const days = Array.from({ length: (end - start) / day }, (_, i) => start + i * day);
  const weightedDays = [...days, ...saleDays.flatMap((date) => Array(5).fill(date))];
  let orderCount = 0;
  let eventCount = 0;
  const creators = vouchers.filter((v) => v.kol);
  const general = vouchers.filter((v) => !v.kol);
  const orders = [];
  const quizzes = [];
  let batch = [];

  for (let session = 1; eventCount < 60000; session++) {
    // Phủ mỗi ngày ít nhất một đơn, sau đó lấy mẫu theo trọng số ngày sale.
    const ordering = orderCount < 800;
    const date = days[session - 1] ?? pick(weightedDays);
    let time = date + faker.number.int({ min: 6 * 60, max: 23 * 60 }) * minute;
    const user = ordering || chance(35) ? pick(customers.filter((u) => u.createdAt <= time)) : null;
    const voucher = chance(35) ? pick(creators) : pick(general);
    const { kol } = voucher;
    const [utmSource, utmMedium, utmCampaign, referrer] = kol
      ? [kol.platform, 'kol', kol.code, `https://www.${kol.platform}.com/`] : pick(channels);
    const utm = { utmSource, utmMedium, utmCampaign };
    const context = {
      sessionId: `seed-${session}`, userId: user?.id ?? null, ...utm, referrer,
      deviceType: chance(65) ? 'mobile' : chance(75) ? 'desktop' : 'tablet',
    };
    const events = [];
    function track(eventName, props, productId = null, pagePath = null) {
      events.push({ ...context, eventName, props, productId, pagePath, createdAt: new Date(time) });
      time += minute;
    }
    track('page_view', { path: '/', title: 'GlowLab' }, null, '/');
    if (ordering || chance(72)) {
      const selected = faker.helpers.arrayElements(products, chance(25) ? 2 : 1);
      const first = selected[0];
      const quiz = quizzes.length < 1500 && chance(18);
      const chat = chance(8);
      if (quiz) {
        track('quiz_start', {});
        const result = makeQuiz(faker, context, first.concerns, new Date(time));
        quizzes.push(result);
        track('quiz_complete', { skin_type: result.skinType, concerns: result.concerns });
      }
      if (chat) track('chat_message', {});
      if (chance(5)) track('barcode_scan', { barcode: first.barcode, found: true }, first.id);
      const items = selected.map((p) => {
        const unitPrice = p.salePrice ?? p.price;
        const path = `/san-pham/${p.slug}`;
        track('page_view', { path, title: p.name }, p.id, path);
        track('product_view', { product_id: p.id, price: unitPrice }, p.id, path);
        return { productId: p.id, qty: chance(12) ? 2 : 1, unitPrice, unitCost: p.costPrice };
      });
      const cart = ordering || chance(30);
      if (cart) {
        for (const { productId, qty } of items) {
          track('add_to_cart', { product_id: productId, qty, source: quiz ? 'quiz' : chat ? 'chat' : 'product' }, productId);
        }
      }
      if (ordering || (cart && chance(45))) {
        const subtotal = items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
        track('begin_checkout', { cart_value: subtotal });
        if (ordering) {
          const apply = chance(kol ? 75 : 20);
          const eligible = apply && subtotal >= voucher.minOrder && voucher.usedCount < voucher.maxUses;
          if (apply) track('apply_voucher', { code: voucher.code, success: eligible });
          const discount = eligible ? Math.min(voucher.maxDiscount, Math.round(subtotal * voucher.value / 100)) : 0;
          const total = subtotal - discount;
          const order = await createOrder(prisma, faker, {
            number: ++orderCount, user, items, subtotal, discount, total, time, utm,
            voucherId: eligible ? voucher.id : null,
          });
          const { paidAt, cancelledAt } = order;
          orders.push(order);
          if (eligible && !cancelledAt) voucher.usedCount++;
          if (paidAt) {
            time = paidAt.getTime();
            track('purchase', { order_id: order.id, total });
          }
        }
      }
    }
    const rows = events.slice(0, 60000 - eventCount);
    batch.push(...rows);
    eventCount += rows.length;
    if (batch.length >= 1000 || eventCount === 60000) {
      await prisma.event.createMany({ data: batch });
      batch = [];
    }
  }
  for (const { id, usedCount } of vouchers) {
    await prisma.voucher.update({ where: { id }, data: { usedCount } });
  }
  await prisma.quizResult.createMany({ data: quizzes });
  await seedPayments(prisma, orders, faker);
  await seedLogins(prisma, customers, faker, start, end);
  return { orderCount, eventCount };
}
