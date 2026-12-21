// Chủ sở hữu: SV1 (tuần 2). Luồng chi tiết: docs/THIET_KE_HE_THONG.md mục 6.3.
import { Router } from 'express';
import { notImplemented } from '../../lib/httpError.js';

const router = Router();

// TODO(SV1): kiểm tra đơn thuộc user + PENDING, tạo Payment(txnRef), gọi createPaymentUrl() trong services/vnpay.js
router.post('/vnpay/create', notImplemented('SV1', 'tạo URL thanh toán VNPay'));
// TODO(SV1): verifyReturn(req.query) → đối chiếu txnRef + amount → idempotent cập nhật PAID → redirect về APP_URL/thanh-toan/ket-qua
router.get('/vnpay/return', notImplemented('SV1', 'VNPay return URL'));
// TODO(SV1): giống return nhưng trả JSON { RspCode, Message } theo chuẩn VNPay
router.get('/vnpay/ipn', notImplemented('SV1', 'VNPay IPN'));

export default router;
