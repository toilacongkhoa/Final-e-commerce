import { describe, expect, it } from 'vitest';
import { createPaymentUrl, verifyReturn } from '../src/services/vnpay.js';
import { scoreQuiz } from '../src/modules/quiz/scoring.js';
import { ean13 } from '../prisma/seed/ean13.js';

describe('VNPay', () => {
  it('chữ ký tạo ra được xác minh lại hợp lệ', () => {
    const url = new URL(createPaymentUrl({ txnRef: 'GL0001', amount: 350000, orderInfo: 'Thanh toan don GL0001', ipAddr: '127.0.0.1' }));
    const query = Object.fromEntries(url.searchParams);
    expect(query.vnp_Amount).toBe('35000000');
    expect(verifyReturn(query).valid).toBe(true);
  });

  it('phát hiện số tiền bị sửa', () => {
    const url = new URL(createPaymentUrl({ txnRef: 'GL0002', amount: 350000, orderInfo: 'x', ipAddr: '127.0.0.1' }));
    const query = Object.fromEntries(url.searchParams);
    query.vnp_Amount = '100';
    expect(verifyReturn(query).valid).toBe(false);
  });
});

describe('Skin Quiz', () => {
  it('da dầu', () => {
    expect(scoreQuiz({ q1: 'b', q2: 'b', q3: 'c', q4: 'b', q5: 'c', q6: 'c', concerns: ['acne'] }).skinType).toBe('OILY');
  });
  it('da khô', () => {
    expect(scoreQuiz({ q1: 'a', q2: 'a', q3: 'c', q4: 'a', q5: 'a', q6: 'a' }).skinType).toBe('DRY');
  });
  it('da nhạy cảm', () => {
    expect(scoreQuiz({ q1: 'a', q2: 'a', q3: 'a', q4: 'd', q5: 'b', q6: 'b' }).skinType).toBe('SENSITIVE');
  });
});

describe('EAN-13', () => {
  it('chữ số kiểm tra đúng', () => {
    expect(ean13(1)).toHaveLength(13);
    expect(ean13(1, '400638133393').slice(0, 13)).toBe('4006381333931');
  });
});
