import { createHmac, timingSafeEqual } from 'node:crypto';
import { Router } from 'express';
import { env } from '../../config/env.js';
import { prisma } from '../../lib/prisma.js';
import { ah, HttpError } from '../../lib/httpError.js';
import { requireAuth } from '../../middlewares/auth.js';
import { renderInvoice } from './pdf.js';

export const invoiceRouter = Router();
export const verifyRouter = Router();

const fields = { code: true, paidAt: true, status: true, total: true };
const valid = order => order?.paidAt && ['PAID', 'SHIPPING', 'COMPLETED'].includes(order.status);

// Khóa xác thực dùng riêng cho chứng từ, không đưa mã định danh khách hàng vào QR.
export function proof(order) {
  return createHmac('sha256', env.INVOICE_SECRET || env.JWT_ACCESS_SECRET)
    .update(JSON.stringify(['invoice-v1', order.code, order.total, order.paidAt])).digest('base64url');
}

invoiceRouter.get('/:code/invoice.pdf', requireAuth, ah(async (req, res) => {
  const order = await prisma.order.findFirst({
    where: { code: req.params.code, userId: req.user.id },
    select: { ...fields, subtotal: true, discount: true, shippingFee: true, paymentMethod: true,
      receiverName: true, voucher: { select: { code: true } },
      items: { select: { productName: true, unitPrice: true, qty: true, product: { select: { name: true } } },
        orderBy: { productId: 'asc' } } },
  });
  if (!order) throw new HttpError(404, 'Không tìm thấy đơn hàng.');
  if (!valid(order)) throw new HttpError(409, 'Chỉ cấp hóa đơn cho đơn đã thanh toán.');
  const url = new URL('/verify/' + encodeURIComponent(order.code), env.APP_URL);
  url.searchParams.set('key', proof(order));
  const pdf = await renderInvoice(order, url.toString());
  res.set('Cache-Control', 'private, no-store').attachment(order.code + '.pdf').send(pdf);
}));

verifyRouter.get('/:code', ah(async (req, res) => {
  const order = await prisma.order.findUnique({ where: { code: req.params.code }, select: fields });
  const key = req.query.key;
  if (!valid(order) || order.code !== req.params.code || typeof key !== 'string' || !/^[\w-]{43}$/.test(key) ||
      !timingSafeEqual(Buffer.from(key), Buffer.from(proof(order)))) {
    throw new HttpError(404, 'Không thể xác thực hóa đơn. Vui lòng quét lại mã QR trên bản gốc.');
  }
  res.set('Cache-Control', 'no-store').json(order);
}));
