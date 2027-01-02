// Probe only the first redirect. No order, bank, card or browser session.
import { randomBytes } from 'node:crypto';
import { env } from '../server/src/config/env.js';
import { configured, createPaymentUrl } from '../server/src/services/vnpay.js';

if (!configured() || env.VNPAY_URL !== 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html') {
  throw new Error('Cần cấu hình VNPAY Sandbox.');
}
if (env.VNPAY_RETURN_URL !== new URL('/api/payments/vnpay/return', env.APP_URL).href) {
  throw new Error('Return URL chưa khớp với tên miền triển khai.');
}
const url = createPaymentUrl({
  txnRef: 'GL' + randomBytes(8).toString('hex').toUpperCase(),
  amount: 10000, orderInfo: 'Kiem tra ket noi GlowLab', ipAddr: '127.0.0.1',
});
try {
  const result = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(15000) });
  const location = result.headers.get('location');
  const next = location && new URL(location, env.VNPAY_URL);
  if (next?.pathname.toLowerCase().endsWith('/error.html')) {
    const code = next.searchParams.get('code');
    console.error('VNPAY Sandbox', code, code === '71' ? 'Website này chưa được phê duyệt' : 'Kiểm tra lại cấu hình merchant');
    process.exitCode = 1;
  } else if (next && next.origin === new URL(env.VNPAY_URL).origin && result.status === 302) {
    console.log('VNPAY đã chuyển hướng trong Sandbox. Cần dùng đơn thử để xác nhận thanh toán và IPN.');
  } else {
    console.error('Chưa xác định trạng thái cổng. HTTP', result.status);
    process.exitCode = 2;
  }
} catch {
  console.error('Không đọc được phản hồi của VNPAY Sandbox.');
  process.exitCode = 2;
}
