import { probeSandbox } from '../server/src/services/vnpayStatus.js';

const result = await probeSandbox();
if (result.enabled) {
  console.log('VNPAY đã chuyển hướng trong Sandbox. Cần dùng đơn thử để xác nhận thanh toán và IPN.');
} else {
  console.error('VNPAY Sandbox', result.code ?? '', result.status === 'pending_approval'
    ? 'Website này chưa được phê duyệt' : result.status);
  process.exitCode = result.code ? 1 : 2;
}
