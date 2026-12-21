// Các module chưa làm. Khi bắt đầu một module, tạo thư mục riêng trong modules/ và gỡ dòng tương ứng ở đây.
import { Router } from 'express';
import { notImplemented } from '../../lib/httpError.js';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { chatLimiter } from '../../middlewares/rateLimit.js';

export const cartRouter = Router().all('*', notImplemented('SV1', 'giỏ hàng (tuần 2)'));
export const ordersRouter = Router().all('*', notImplemented('SV1', 'đơn hàng (tuần 2)'));
export const vouchersRouter = Router().all('*', notImplemented('SV1', 'voucher (tuần 2)'));
export const chatRouter = Router().post('/', chatLimiter, notImplemented('SV1', 'chatbot Gemini (tuần 3)'));
export const ingredientsRouter = Router().get('/:slug', notImplemented('SV1', 'trang thành phần (tuần 3)'));
export const verifyRouter = Router().get('/:code', notImplemented('SV1', 'xác thực hóa đơn QR (tuần 3)'));
export const adminRouter = Router()
  .use(requireAuth, requireRole('ADMIN', 'STAFF'))
  .all('*', notImplemented('SV1', 'API quản trị (tuần 3)'));
