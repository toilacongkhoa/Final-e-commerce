import { randomBytes } from 'node:crypto';
import { env } from '../config/env.js';
import { configured, createPaymentUrl } from './vnpay.js';

const sandbox = 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';
const unavailable = { enabled: false, status: 'unavailable' };

// Kiểm tra chuyển hướng đầu tiên, không mở phiên ngân hàng và không ghi đơn vào MySQL.
export async function probeSandbox() {
  if (!configured() || env.VNPAY_URL !== sandbox ||
      env.VNPAY_RETURN_URL !== new URL('/api/payments/vnpay/return', env.APP_URL).href) {
    return { enabled: false, status: 'misconfigured' };
  }
  const url = createPaymentUrl({
    txnRef: 'CHECK' + randomBytes(8).toString('hex').toUpperCase(),
    amount: 10000, orderInfo: 'Kiem tra ket noi GlowLab', ipAddr: '127.0.0.1',
  });
  try {
    const result = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(6000) });
    const location = result.headers.get('location');
    await result.body?.cancel();
    if (!location || result.status !== 302) return unavailable;
    const next = new URL(location, sandbox);
    if (next.origin !== new URL(sandbox).origin) return unavailable;
    if (next.pathname.toLowerCase().endsWith('/error.html')) {
      const code = next.searchParams.get('code');
      return { enabled: false, status: code === '71' ? 'pending_approval' : 'rejected',
        code: /^\d{2}$/.test(code) ? code : null };
    }
    if (!next.pathname.startsWith('/paymentv2/')) return unavailable;
    return { enabled: true, status: 'redirected' };
  } catch {
    return unavailable;
  }
}

// Chỉ gọi từ API khi bật kiểm tra Sandbox. Dùng chung một lần kiểm tra cho các yêu cầu đồng thời.
let last;
let retryAfter = 0;
let checking;
export async function gatewayStatus({ refresh = false } = {}) {
  if (!configured()) return { enabled: false, status: 'missing' };
  if (!env.VNPAY_SANDBOX_CHECK) return { enabled: true, status: 'configured' };
  if (checking) return checking;
  if (!refresh || last?.enabled || Date.now() < retryAfter) return last ?? unavailable;
  checking = probeSandbox().then(result => {
    last = result;
    retryAfter = Date.now() + 60000;
    return result;
  }).finally(() => { checking = undefined; });
  return checking;
}
