import { describe, expect, it, vi } from 'vitest';
import { totals, quote } from '../src/modules/checkout/pricing.js';
import { placeOrder } from '../src/modules/checkout/checkout.service.js';
import { changeOrder } from '../src/modules/admin/orders.js';

const now = new Date('2027-01-01');
const voucher = {
  code: 'GLOW', type: 'PERCENT', value: 10, minOrder: 300000, maxDiscount: 100000,
  startsAt: new Date('2026-12-01'), endsAt: new Date('2027-02-01'), usedCount: 0, maxUses: 1,
};

describe('COD pricing', () => {
  it('checks free shipping before discount and caps percentage discounts', () => {
    expect(totals(500000, voucher, now)).toMatchObject({ shipping: 0, total: 450000 });
    expect(totals(1200000, voucher, now).discount).toBe(100000);
    expect(totals(499999, null, now).shipping).toBe(30000);
  });

  it('limits a fixed discount to the item subtotal', () => {
    expect(totals(300000, { ...voucher, type: 'FIXED', value: 400000, maxDiscount: null }, now).total).toBe(30000);
  });

  it('rejects expired, upcoming, exhausted and ineligible vouchers', () => {
    for (const fields of [{ endsAt: now }, { startsAt: new Date(+now + 1) }, { usedCount: 1 }, { minOrder: 400000 }]) {
      expect(() => totals(300000, { ...voucher, ...fields }, now)).toThrow();
    }
  });

  it('uses current database prices, keeps cost private and rejects insufficient stock', async () => {
    const product = { id: 4, price: 280000, salePrice: 255000, costPrice: 100000, stock: 2 };
    const db = { product: { findMany: async () => [product] } };
    const { summary } = await quote(db, [{ id: 4, qty: 2, price: 1 }]);
    expect(summary.total).toBe(510000);
    expect(summary.prices).toEqual([{ id: 4, price: 255000 }]);
    await expect(quote(db, [{ id: 4, qty: 3 }])).rejects.toMatchObject({ status: 409 });
  });
});

describe('COD state changes', () => {
  it('returns the existing order for a converted revision without charging twice', async () => {
    const db = { $queryRaw: vi.fn(), cart: { findFirst: vi.fn() },
      order: { findFirst: vi.fn().mockResolvedValue({ code: 'GL-42' }) } };
    expect(await placeOrder(db, 4, { revision: 'retry' })).toEqual({ code: 'GL-42' });
    expect(db.order.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: 4, checkoutKey: 'retry' } }));
  });

  it('releases reserved inventory and voucher only once even if two requests see PENDING', async () => {
    const db = {
      order: {
        findUniqueOrThrow: async () => ({ status: 'PENDING', paymentMethod: 'COD', checkoutKey: 'v1', voucherId: 5 }),
        updateMany: vi.fn().mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 }),
      },
      orderItem: { findMany: async () => [{ productId: 7, qty: 2 }] },
      product: { update: vi.fn() }, voucher: { updateMany: vi.fn() }, payment: { deleteMany: vi.fn() },
    };
    await changeOrder(db, 3, { status: 'CANCELLED' });
    await expect(changeOrder(db, 3, { status: 'CANCELLED' })).rejects.toMatchObject({ status: 409 });
    expect(db.product.update).toHaveBeenCalledExactlyOnceWith({ where: { id: 7 }, data: { stock: { increment: 2 } } });
    expect(db.voucher.updateMany).toHaveBeenCalledExactlyOnceWith({
      where: { id: 5, usedCount: { gt: 0 } }, data: { usedCount: { decrement: 1 } },
    });
    expect(db.payment.deleteMany).toHaveBeenCalledOnce();
  });
});
