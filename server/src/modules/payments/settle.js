import { prisma } from '../../lib/prisma.js';
import { env } from '../../config/env.js';
import { configured, paymentWindow, verifyReturn } from '../../services/vnpay.js';
import { changeOrder, recordPurchase } from '../admin/orders.js';

const reply = (RspCode, Message, code) => ({ RspCode, Message, code });

async function lockedPayment(db, txnRef) {
  await db.$queryRaw`SELECT id FROM payments WHERE txn_ref = ${txnRef} FOR UPDATE`;
  return db.payment.findUnique({ where: { txnRef }, include: { order: true } });
}

async function fail(db, payment, data) {
  await db.payment.update({ where: { id: payment.id }, data: { ...data, status: 'FAILED' } });
  await changeOrder(db, payment.orderId, { status: 'CANCELLED', paymentFailed: true });
}

export async function settle(query, client = prisma) {
  if (!configured()) return reply('99', 'Merchant not configured');
  const { valid, params: p } = verifyReturn(query);
  if (!valid || p.vnp_TmnCode !== env.VNPAY_TMN_CODE) return reply('97', 'Invalid signature');
  if (!p.vnp_TxnRef || !/^\d{2}$/.test(p.vnp_ResponseCode) || !/^\d{2}$/.test(p.vnp_TransactionStatus)) {
    return reply('99', 'Invalid response');
  }

  return client.$transaction(async db => {
    // Return và IPN có thể đến đồng thời, hoặc được gửi lại sau khi đã xử lý.
    const payment = await lockedPayment(db, p.vnp_TxnRef);
    if (!payment || payment.provider !== 'VNPAY' || payment.txnRef !== p.vnp_TxnRef ||
        !payment.order.checkoutKey || payment.order.paymentMethod !== 'VNPAY') return reply('01', 'Order not found');
    const { order } = payment;
    if (payment.amount !== order.total || String(order.total * 100) !== p.vnp_Amount ||
        (p.vnp_CurrCode && p.vnp_CurrCode !== 'VND')) return reply('04', 'Invalid amount');
    if (payment.status !== 'PENDING' || order.status !== 'PENDING' || order.paidAt) {
      return reply('02', 'Order already confirmed', order.code);
    }
    const data = { signatureValid: true, bankCode: p.vnp_BankCode, responseCode: p.vnp_ResponseCode,
      raw: { transactionNo: p.vnp_TransactionNo ?? null, status: p.vnp_TransactionStatus, payDate: p.vnp_PayDate ?? null } };
    if (p.vnp_ResponseCode === '00' && p.vnp_TransactionStatus === '00') {
      await db.payment.update({ where: { id: payment.id }, data: { ...data, status: 'SUCCESS' } });
      await db.order.update({ where: { id: order.id }, data: { status: 'PAID', paidAt: new Date() } });
      await recordPurchase(db, order, order.id);
    } else if (p.vnp_ResponseCode !== '00' && p.vnp_TransactionStatus === '02') {
      await fail(db, payment, data);
    } else return reply('99', 'Inconsistent response');
    return reply('00', 'Confirm Success', order.code);
  });
}

// Cho IPN thêm 15 phút sau khi liên kết hết hạn, rồi trả kho cả khi người dùng đóng tab.
export async function expirePayments() {
  const pending = await prisma.payment.findMany({
    where: { provider: 'VNPAY', status: 'PENDING', createdAt: { lt: new Date(Date.now() - 2 * paymentWindow) },
      order: { checkoutKey: { not: null }, status: 'PENDING', paidAt: null } },
    select: { txnRef: true }, take: 100,
  });
  for (const { txnRef } of pending) {
    await prisma.$transaction(async db => {
      const payment = await lockedPayment(db, txnRef);
      if (payment?.status === 'PENDING' && payment.order.status === 'PENDING') {
        await fail(db, payment, { responseCode: 'EXPIRED' });
      }
    });
  }
}
