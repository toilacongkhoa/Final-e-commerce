import { Router } from 'express';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { prisma } from '../../lib/prisma.js';
import { ah, HttpError } from '../../lib/httpError.js';
import { clientIp } from '../../lib/request.js';
import { optionalAuth, requireAuth } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { gatewayStatus } from '../../services/vnpayStatus.js';
import { createPaymentUrl, paymentWindow } from '../../services/vnpay.js';
import { checkout } from '../checkout/checkout.routes.js';
import { placeOrder } from '../checkout/checkout.service.js';
import { settle } from './settle.js';

const router = Router();
const body = z.union([
  checkout.extend({ method: z.literal('VNPAY') }),
  z.object({ orderCode: z.string().trim().min(1).max(64) }).strict(),
]);

router.get('/vnpay/status', optionalAuth, ah(async (req, res) => {
  res.set('Cache-Control', 'no-store').json(await gatewayStatus({ refresh: !!req.user }));
}));
router.post('/vnpay/create', requireAuth, validate({ body }), ah(async (req, res) => {
  const gateway = await gatewayStatus({ refresh: true });
  if (!gateway.enabled) {
    const message = gateway.status === 'pending_approval'
      ? 'VNPAY đang chờ duyệt website (mã 71). Bạn có thể chọn COD.'
      : 'VNPAY Sandbox chưa sẵn sàng. Bạn có thể chọn COD.';
    return res.status(503).json({ error: message, status: gateway.status });
  }
  const input = req.valid.body;
  const userId = req.user.id;
  const result = await prisma.$transaction(async db => {
    const code = input.orderCode ?? (await placeOrder(db, userId, input)).code;
    const payment = await db.payment.findFirst({
      where: { order: { code, userId, paymentMethod: 'VNPAY', checkoutKey: { not: null } }, provider: 'VNPAY' },
      include: { order: true },
    });
    if (!payment) throw new HttpError(404, 'Không tìm thấy giao dịch của bạn.');
    const { order, amount, txnRef, createdAt } = payment;
    if (order.status !== 'PENDING' || order.paidAt || payment.status !== 'PENDING' || amount !== order.total) {
      throw new HttpError(409, 'Giao dịch đã xử lý. Hãy kiểm tra Đơn hàng của tôi.');
    }
    if (Date.now() >= +createdAt + paymentWindow) {
      throw new HttpError(409, 'Liên kết đã hết hạn. Hệ thống đang đối soát giao dịch.');
    }
    const ip = clientIp(req).replace(/^::ffff:/, '');
    const url = createPaymentUrl({ txnRef, amount, orderInfo: 'Thanh toan don ' + txnRef,
      ipAddr: ip === '::1' ? '127.0.0.1' : ip, now: createdAt });
    return { code, url };
  });
  res.set('Cache-Control', 'no-store').json(result);
}));

router.get('/vnpay/ipn', ah(async (req, res) => {
  try {
    const { RspCode, Message } = await settle(req.query);
    res.json({ RspCode, Message });
  } catch {
    res.json({ RspCode: '99', Message: 'Processing error' });
  }
}));

router.get('/vnpay/return', ah(async (req, res) => {
  const target = new URL('/thanh-toan/ket-qua', env.APP_URL);
  // Sandbox chạy localhost có thể không nhận được IPN. Chỉ xử lý phản hồi đã xác minh.
  try {
    const { code } = await settle(req.query);
    if (code) target.searchParams.set('ma', code);
    else target.searchParams.set('loi', 'vnpay');
  } catch {
    target.searchParams.set('loi', 'vnpay');
  }
  res.redirect(303, target.toString());
}));

export default router;
