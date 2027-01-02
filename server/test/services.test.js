import { describe, expect, it, vi } from 'vitest';
import { createHmac } from 'node:crypto';
import { settle } from '../src/modules/payments/settle.js';
import { env } from '../src/config/env.js';
import { proof } from '../src/modules/invoices/invoices.js';
import { renderInvoice } from '../src/modules/invoices/pdf.js';
import { advise } from '../src/modules/chat/chat.routes.js';
import { eligible, rank, recommend } from '../src/modules/quiz/routine.js';

const order = { id: 2, total: 459000, paymentMethod: 'VNPAY', status: 'PENDING', checkoutKey: 'cart',
  code: 'GL-EXAMPLE', paidAt: null, sessionId: 'demo-test', userId: 3 };

function signed(params = {}) {
  const query = { vnp_TmnCode: env.VNPAY_TMN_CODE, vnp_TxnRef: 'GLEXAMPLE', vnp_Amount: '45900000',
    vnp_TransactionStatus: '00', vnp_ResponseCode: '00', ...params };
  const encoded = new URLSearchParams(query);
  encoded.sort();
  return { ...query, vnp_SecureHash: createHmac('sha512', env.VNPAY_HASH_SECRET).update(encoded.toString()).digest('hex') };
}

function fixture() {
  const payment = { id: 5, amount: order.total, provider: 'VNPAY', txnRef: 'GLEXAMPLE', orderId: order.id,
    order: { ...order }, status: 'PENDING' };
  const db = {
    $queryRaw: vi.fn(), $transaction: fn => fn(db),
    order: { update: vi.fn(), findUniqueOrThrow: async () => payment.order, updateMany: async () => ({ count: 1 }) },
    payment: {
      findUnique: async () => payment, update: vi.fn(({ data }) => Object.assign(payment, data)), deleteMany: vi.fn(),
    },
    event: { create: vi.fn() }, product: { update: vi.fn() },
    orderItem: { findMany: async () => [{ productId: 6, qty: 2 }] },
  };
  return db;
}

describe('VNPay', () => {
  it('rejects malformed fields, mismatched merchants, missing status and invalid amounts', async () => {
    const db = fixture();
    for (const query of [
      { ...signed(), vnp_SecureHash: 'a' }, { ...signed(), vnp_Amount: ['45900000'] },
      signed({ vnp_TmnCode: 'OTHER' }), signed({ vnp_TransactionStatus: '' }), signed({ vnp_Amount: '100' }),
      signed({ vnp_ResponseCode: '99', vnp_TransactionStatus: '01' }),
    ]) expect((await settle(query, db)).RspCode).not.toBe('00');
    expect(db.payment.update).not.toHaveBeenCalled();
    expect(db.order.update).not.toHaveBeenCalled();
  });

  it('records only one purchase across repeated callbacks', async () => {
    const db = fixture();
    expect(await settle(signed(), db)).toMatchObject({ RspCode: '00', code: order.code });
    expect(await settle(signed(), db)).toMatchObject({ RspCode: '02', code: order.code });
    expect(db.order.update).toHaveBeenCalledExactlyOnceWith({
      where: { id: order.id }, data: { status: 'PAID', paidAt: expect.any(Date) },
    });
    expect(db.event.create).toHaveBeenCalledOnce();
    expect(db.product.update).not.toHaveBeenCalled();
  });

  it('releases a cancelled reservation without reporting a purchase', async () => {
    const db = fixture();
    const cancel = signed({ vnp_ResponseCode: '24', vnp_TransactionStatus: '02' });
    await settle(cancel, db);
    await settle(cancel, db);
    expect(db.product.update).toHaveBeenCalledExactlyOnceWith({ where: { id: 6 }, data: { stock: { increment: 2 } } });
    expect(db.event.create).not.toHaveBeenCalled();
  });
});

describe('Invoices', () => {
  const paid = { ...order, receiverName: 'Nguyễn Thị Ánh', paidAt: new Date(), subtotal: 510000,
    shippingFee: 0, discount: 51000, status: 'PAID' };
  it('ties verification to the paid amount and keeps it stable during shipping', () => {
    expect(proof(paid)).toBe(proof({ ...paid, status: 'SHIPPING' }));
    expect(proof(paid)).not.toBe(proof({ ...paid, total: 100 }));
    expect(proof(paid)).not.toBe(proof({ ...paid, code: 'GL-OTHER' }));
  });
  it('renders a paginated PDF with a clickable verification link', async () => {
    const url = 'http://localhost:5173/verify/GL-EXAMPLE?key=' + proof(paid);
    const items = Array.from({ length: 51 }, () => ({ productName: 'Kem dưỡng ẩm', qty: 1, unitPrice: 10000 }));
    const doc = (await renderInvoice({ ...paid, items }, url)).toString('latin1');
    expect(doc.startsWith('%PDF-')).toBe(true);
    expect(doc.match(/\/Type \/Page\b/g).length).toBeGreaterThan(1);
    expect(doc).toContain(url);
  });
});

describe('Quiz and advice', () => {
  const products = [1, 2, 3].map(id => ({ id, name: 'A' + id, brand: { name: 'B' }, category: { slug: 'serum', name: 'Serum' },
    concerns: id === 1 ? [] : ['acne'], ratingAvg: id === 1 ? 5 : id + 1, ratingCount: 1 }));
  const ctx = { products, profile: { sensitive: true, skinType: 'OILY', concerns: ['acne'] }, relevant: true };
  const model = ids => ({ generateContent: async () => ({ response: { text: () => JSON.stringify({
    reply: 'OK', recommendations: ids.map(productId => ({ productId, reason: 'Theo ngân sách.' })),
  }) } }) });

  it('screens alternatives for sensitive skin and ranks by concerns before rating', async () => {
    const db = { product: { findMany: vi.fn().mockResolvedValue(products) } };
    expect(eligible(ctx.profile)).toMatchObject({ stock: { gt: 0 }, ingredients: { none: { ingredient: { irritant: true } } } });
    expect(rank(products, ['acne']).map(p => p.id)).toEqual([3, 2, 1]);
    const routine = await recommend(db, ctx.profile);
    expect(routine).toHaveLength(5);
    expect(routine[2].items[0].id).toBe(3);
    expect(routine[4].dayOnly).toBe(true);
  });

  it('rejects duplicate and unknown product ids and keeps individual reasons', async () => {
    expect(await advise('serum', ctx, model([2]))).toMatchObject({ source: 'gemini', products: [{ id: 2, reason: 'Theo ngân sách.' }] });
    for (const m of [model([2, 2]), model([99]), null, { generateContent: async () => { throw new Error('quota'); } }]) {
      expect(await advise('serum', ctx, m)).toMatchObject({ source: 'catalog', products });
    }
  });
});
