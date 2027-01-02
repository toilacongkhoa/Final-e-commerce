import { randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { HttpError } from '../../lib/httpError.js';
import { quote } from './pricing.js';

const product = { select: {
  id: true, name: true, slug: true, price: true, salePrice: true, stock: true,
  brand: { select: { name: true } }, category: { select: { slug: true } },
  images: { select: { url: true }, orderBy: { sortOrder: 'asc' }, take: 1 },
} };

export const orderFields = {
  code: true, status: true, paymentMethod: true, createdAt: true, paidAt: true, completedAt: true, cancelledAt: true,
  subtotal: true, discount: true, shippingFee: true, total: true, voucher: { select: { code: true } },
  receiverName: true, phone: true, addressLine: true, province: true, contactEmail: true, giftBag: true,
  items: { select: { qty: true, unitPrice: true, productName: true, product } },
};

export async function readCart(db, userId) {
  return await db.cart.findFirst({
    where: { userId, status: 'ACTIVE' }, orderBy: { id: 'desc' },
    select: { revision: true, giftBag: true, items: { select: { qty: true, product } } },
  }) ?? { revision: null, items: [], giftBag: null };
}

// Cả tạo giỏ lần đầu và chốt đơn đều khóa cùng một tài khoản trước khi đọc giỏ.
async function currentCart(db, userId) {
  await db.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
  return db.cart.findFirst({ where: { userId, status: 'ACTIVE' }, orderBy: { id: 'desc' }, include: { items: true } });
}

const staleCart = () => new HttpError(409, 'Giỏ hàng đã thay đổi. Hãy tải lại trang để kiểm tra.');

export async function saveCart(db, userId, { revision, items, giftBag, sessionId }) {
  const cart = await currentCart(db, userId);
  if ((cart?.revision ?? null) !== revision) throw staleCart();
  if (!items.length) {
    if (cart) await db.cart.delete({ where: { id: cart.id } });
    return { revision: null };
  }
  const data = {
    revision: randomUUID(), sessionId, giftBag: giftBag ?? Prisma.DbNull,
    items: { create: items.map(({ id, qty }) => ({ productId: id, qty })) },
  };
  if (cart) {
    await db.cartItem.deleteMany({ where: { cartId: cart.id } });
    await db.cart.update({ where: { id: cart.id }, data });
  } else await db.cart.create({ data: { userId, ...data } });
  return { revision: data.revision };
}

export async function placeOrder(db, userId, input) {
  const { revision, code, recipient, sessionId, utmSource, utmMedium, utmCampaign, expected } = input;
  const online = input.method === 'VNPAY';
  const cart = await currentCart(db, userId);
  // Gửi lại sau khi mất kết nối sẽ nhận đúng mã đơn đã tạo cho phiên bản giỏ này.
  const previous = await db.order.findFirst({ where: { userId, checkoutKey: revision },
    select: { code: true, paymentMethod: true } });
  if (previous) {
    if (previous.paymentMethod !== input.method) throw staleCart();
    return { code: previous.code };
  }
  if (cart?.revision !== revision || !cart.items.length) throw staleCart();
  const items = cart.items.map(({ productId, qty }) => ({ id: productId, qty }));
  const { lines, products, voucher, summary } = await quote(db, items, code);
  const { subtotal, discount, shipping, total, prices } = summary;
  if (expected.total !== total || expected.discount !== discount || prices.length !== expected.prices.length ||
      prices.some(({ id, price }) => !expected.prices.some(p => p.id === id && p.price === price))) {
    throw new HttpError(409, 'Giá đã thay đổi. Vui lòng xem lại đơn.');
  }

  if (online && (total < 5000 || total >= 1000000000)) {
    throw new HttpError(400, 'Số tiền nằm ngoài hạn mức VNPay. Hãy chọn COD.');
  }

  // Cập nhật có điều kiện theo thứ tự mã sản phẩm để xử lý nhiều người cùng mua.
  for (const { id, price, salePrice, costPrice } of products) {
    const { qty } = lines.find(line => line.productId === id);
    const changed = await db.product.updateMany({
      where: { id, price, salePrice, costPrice, stock: { gte: qty }, status: 'ACTIVE' },
      data: { stock: { decrement: qty } },
    });
    if (!changed.count) throw new HttpError(409, 'Giá hoặc tồn kho vừa thay đổi. Vui lòng xem lại đơn.');
  }
  if (voucher) {
    const { id, value, type, maxDiscount, minOrder, maxUses } = voucher;
    const now = new Date();
    const changed = await db.voucher.updateMany({
      where: { id, code, value, type, maxDiscount, minOrder, maxUses, startsAt: { lte: now }, endsAt: { gt: now },
        ...(maxUses != null && { usedCount: { lt: maxUses } }) },
      data: { usedCount: { increment: 1 } },
    });
    if (!changed.count) throw new HttpError(409, 'Mã ưu đãi vừa thay đổi hoặc đã hết lượt.');
  }
  const ref = 'GL-' + randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase();
  const order = await db.order.create({
    select: { code: true },
    data: {
      code: ref, userId, checkoutKey: revision, sessionId, paymentMethod: input.method, utmSource, utmMedium, utmCampaign,
      subtotal, discount, shippingFee: shipping, total, voucherId: voucher?.id, giftBag: cart.giftBag ?? Prisma.DbNull,
      receiverName: recipient.name, contactEmail: recipient.email, phone: recipient.phone, province: recipient.city,
      addressLine: [recipient.address, recipient.ward].join(', '),
      items: { create: lines },
      payments: { create: { provider: input.method, txnRef: online ? ref.replace('-', '') : ref + '-COD', amount: total } },
    },
  });
  await db.cart.update({ where: { id: cart.id }, data: { status: 'CONVERTED' } });
  return order;
}
