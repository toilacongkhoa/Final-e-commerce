import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { ah, HttpError } from '../../lib/httpError.js';
import { requireAuth } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { changeOrder } from '../admin/orders.js';
import { orderFields, placeOrder, readCart, saveCart } from './checkout.service.js';
import { quote } from './pricing.js';

const number = z.number().int().positive().max(2147483647);
const lines = z.array(z.object({ id: number, qty: number })).max(100);
const unique = rows => new Set(rows.map(row => row.id)).size === rows.length;
const sessionId = z.string().min(8).max(64);
const revision = z.string().uuid();
const code = z.string().trim().max(64).toUpperCase().default('');
const text = z.string().trim().min(1).max(191);
const bag = z.number().int().min(0).max(1);
const cart = z.object({
  revision: revision.nullable(), sessionId, items: lines.refine(unique),
  giftBag: z.object({ size: bag, color: bag }).nullish(),
});
export const checkout = z.object({
  revision, sessionId, code, method: z.literal('COD'),
  utmSource: text.max(60).nullish(), utmMedium: text.max(60).nullish(), utmCampaign: text.max(80).nullish(),
  recipient: z.object({
    name: text.min(2), email: text.email(), phone: text.regex(/^0\d{9}$/),
    address: text.min(3).max(140), ward: text.max(49), city: text,
  }),
  expected: z.object({
    total: z.number().int().nonnegative(), discount: z.number().int().nonnegative(),
    prices: z.array(z.object({ id: number, price: z.number().int().nonnegative() })).min(1).max(100),
  }),
});

export const cartRouter = Router().use(requireAuth);
cartRouter.get('/', ah(async (req, res) => res.json(await readCart(prisma, req.user.id))));
cartRouter.put('/', validate({ body: cart }), ah(async (req, res) => {
  try {
    res.json(await prisma.$transaction(db => saveCart(db, req.user.id, req.valid.body)));
  } catch (e) {
    if (e.code === 'P2003') throw new HttpError(409, 'Sản phẩm không còn tồn tại. Hãy kiểm tra lại giỏ.');
    throw e;
  }
}));

export const vouchersRouter = Router();
vouchersRouter.post('/validate', validate({ body: z.object({ items: lines.min(1).refine(unique), code }) }),
  ah(async (req, res) => {
    const { items, code } = req.valid.body;
    res.json((await quote(prisma, items, code)).summary);
  }));

export const ordersRouter = Router().use(requireAuth);
ordersRouter.post('/', validate({ body: checkout }), ah(async (req, res) => {
  const order = await prisma.$transaction(db => placeOrder(db, req.user.id, req.valid.body));
  res.status(201).json(order);
}));
ordersRouter.get('/me', ah(async (req, res) => {
  res.json(await prisma.order.findMany({
    where: { userId: req.user.id }, select: orderFields, orderBy: { createdAt: 'desc' },
  }));
}));

async function ownedOrder(db, req) {
  const order = await db.order.findFirst({
    where: { userId: req.user.id, code: req.params.code }, select: { ...orderFields, id: true },
  });
  if (!order) throw new HttpError(404, 'Không tìm thấy đơn hàng.');
  return order;
}

ordersRouter.get('/:code', ah(async (req, res) => res.json(await ownedOrder(prisma, req))));
ordersRouter.post('/:code/cancel', ah(async (req, res) => {
  const result = await prisma.$transaction(async db => {
    const order = await ownedOrder(db, req);
    if (order.status !== 'PENDING' || order.paidAt || order.paymentMethod !== 'COD') {
      throw new HttpError(409, 'Chỉ có thể hủy đơn COD đang chờ xử lý.');
    }
    await changeOrder(db, order.id, { status: 'CANCELLED' });
    return ownedOrder(db, req);
  });
  res.json(result);
}));
