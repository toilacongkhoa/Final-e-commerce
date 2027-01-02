// Chủ sở hữu: SV1. Ký và xác minh tham số VNPay (HMAC-SHA512).
// Tài liệu: https://sandbox.vnpaytest.vn/apis/docs/thanh-toan-pay/pay.html
import crypto from 'node:crypto';
import { env } from '../config/env.js';

// VNPay yêu cầu sắp xếp key tăng dần và encode giá trị kiểu form (khoảng trắng thành '+')
const encode = (v) => encodeURIComponent(String(v)).replace(/%20/g, '+');
const buildQuery = (params) =>
  Object.keys(params).sort().map((k) => `${encode(k)}=${encode(params[k])}`).join('&');

const sign = (data) => crypto.createHmac('sha512', env.VNPAY_HASH_SECRET).update(Buffer.from(data, 'utf-8')).digest('hex');

const vnDate = (d = new Date()) => {
  const p = (n) => String(n).padStart(2, '0');
  const t = new Date(d.getTime() + 7 * 3_600_000); // GMT+7
  return `${t.getUTCFullYear()}${p(t.getUTCMonth() + 1)}${p(t.getUTCDate())}${p(t.getUTCHours())}${p(t.getUTCMinutes())}${p(t.getUTCSeconds())}`;
};

export const paymentWindow = 15 * 60_000;
export const configured = () => Boolean(env.VNPAY_TMN_CODE.trim() && env.VNPAY_HASH_SECRET.trim());

export function createPaymentUrl({ txnRef, amount, orderInfo, ipAddr, bankCode, now = new Date() }) {
  const params = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: env.VNPAY_TMN_CODE,
    vnp_Locale: 'vn',
    vnp_CurrCode: 'VND',
    vnp_TxnRef: txnRef,
    vnp_OrderInfo: orderInfo,
    vnp_OrderType: 'other',
    vnp_Amount: amount * 100, // VNPay tính theo đơn vị x100
    vnp_ReturnUrl: env.VNPAY_RETURN_URL,
    vnp_IpAddr: ipAddr,
    vnp_CreateDate: vnDate(now),
    vnp_ExpireDate: vnDate(new Date(now.getTime() + paymentWindow)),
    ...(bankCode && { vnp_BankCode: bankCode }),
  };
  const query = buildQuery(params);
  return `${env.VNPAY_URL}?${query}&vnp_SecureHash=${sign(query)}`;
}

// Dùng cho cả Return URL và IPN: trả về { valid, params }
export function verifyReturn(query) {
  const { vnp_SecureHash: received, vnp_SecureHashType: _t, ...rest } = query;
  const vnpParams = Object.fromEntries(Object.entries(rest).filter(([k]) => k.startsWith('vnp_')));
  if (!Object.values(vnpParams).every(value => typeof value === 'string')) return { valid: false, params: {} };
  const expected = sign(buildQuery(vnpParams));
  const valid = typeof received === 'string' && /^[0-9a-f]{128}$/i.test(received) &&
    crypto.timingSafeEqual(Buffer.from(received.toLowerCase()), Buffer.from(expected));
  return { valid, params: vnpParams };
}
