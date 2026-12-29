import { QUESTIONS } from '../../src/modules/quiz/questions.js';
import { scoreQuiz } from '../../src/modules/quiz/scoring.js';

const creators = [
  ['linh_beauty', 'Linh Beauty', 'tiktok', 350000, 15000000, 'LINH10'],
  ['mai_skin', 'Mai Skin', 'instagram', 125000, 6000000, 'MAI10'],
  ['an_review', 'An Review', 'youtube', 220000, 9000000, 'AN10'],
  ['ha_glow', 'Hà Glow', 'facebook', 92000, 4500000, 'HA10'],
  ['vy_daily', 'Vy Daily', 'tiktok', 180000, 8000000, 'VY10'],
  ['thu_makeup', 'Thu Makeup', 'instagram', 75000, 3500000, 'THU10'],
  ['minh_care', 'Minh Care', 'youtube', 148000, 6500000, 'MINH10'],
  ['yen_blog', 'Yến Blog', 'facebook', 53000, 2500000, 'YEN10'],
];

export async function seedMarketing(prisma) {
  const vouchers = [];
  const base = {
    type: 'PERCENT', value: 10, maxDiscount: 100000, minOrder: 300000, maxUses: 500,
    startsAt: new Date('2026-06-01'), endsAt: new Date('2027-03-31'),
  };
  for (const [code, name, platform, followers, campaignCost, coupon] of creators) {
    const kol = await prisma.kol.create({ data: { code, name, platform, followers, campaignCost, commissionRate: 0.08 } });
    const voucher = await prisma.voucher.create({ data: { ...base, code: coupon, kolId: kol.id } });
    vouchers.push({ ...voucher, kol });
  }
  for (const code of ['WELCOME', 'GLOW', 'SKIN', 'SUMMER', 'BEAUTY', 'FLASH', 'WINTER']) {
    vouchers.push(await prisma.voucher.create({ data: { ...base, code: code + '10' } }));
  }
  return vouchers;
}

export function makeQuiz(faker, context, concerns, createdAt) {
  const answers = { concerns };
  for (const q of QUESTIONS) {
    if (!q.multiple) answers[q.id] = faker.helpers.arrayElement(q.options).id;
  }
  const { skinType } = scoreQuiz(answers);
  return { sessionId: context.sessionId, userId: context.userId, answers, skinType, concerns, routine: [], createdAt };
}

export async function seedPayments(prisma, orders, faker) {
  const payments = [];
  const online = faker.helpers.shuffle(orders.filter((o) => o.paymentMethod === 'VNPAY' && o.paidAt));
  // Các lần thử trước khi thanh toán thành công, gồm lỗi và yêu cầu chưa nhận phản hồi.
  const attempts = online.slice(0, 850 - orders.filter((o) => !o.cancelledAt).length);
  function record(o, status, createdAt, invalid = false) {
    const onlinePayment = o.paymentMethod === 'VNPAY';
    const pending = status === 'PENDING';
    payments.push({
      orderId: o.id, provider: o.paymentMethod, txnRef: o.code + '-' + (payments.length + 1),
      amount: o.total, status, bankCode: onlinePayment ? 'NCB' : null,
      responseCode: !onlinePayment || pending ? null : status === 'SUCCESS' ? '00' : '24',
      signatureValid: !onlinePayment || pending ? null : !invalid,
      createdAt, updatedAt: o.paidAt && !pending ? o.paidAt : createdAt,
    });
  }
  attempts.forEach((o, i) => record(o, i < 34 ? 'FAILED' : 'PENDING', o.createdAt, i < 4));
  for (const o of orders) {
    if (!o.cancelledAt) record(o, o.paidAt ? 'SUCCESS' : 'PENDING', o.paidAt ?? o.createdAt);
  }
  await prisma.payment.createMany({ data: payments });
}

export async function seedLogins(prisma, customers, faker, start, end) {
  const attempts = [];
  for (let i = 0; i < 5000; i++) {
    const user = faker.helpers.arrayElement(customers);
    const burst = i < 100;
    const createdAt = burst
      ? new Date(end - 3600000 + i * 3000)
      : faker.date.between({ from: Math.max(start, +user.createdAt), to: end - 1 });
    attempts.push({
      email: burst ? 'admin@glowlab.local' : user.email,
      ip: burst ? '192.0.2.' + (1 + Math.floor(i / 20)) : '198.51.100.' + (1 + i % 254),
      success: !burst && faker.number.int({ min: 1, max: 100 }) <= 92, createdAt,
    });
  }
  await prisma.loginAttempt.createMany({ data: attempts });
}
