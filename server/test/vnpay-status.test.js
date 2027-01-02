import { afterEach, describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { prisma } from '../src/lib/prisma.js';
import { gatewayStatus, probeSandbox } from '../src/services/vnpayStatus.js';

const initial = { ...env };
afterEach(() => {
  Object.assign(env, initial);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});
const base = 'https://sandbox.vnpayment.vn/paymentv2/';
const check = () => gatewayStatus({ refresh: true });

describe('sandbox readiness', () => {
  it('does not probe with missing credentials, disabled checks or a different host', async () => {
    const network = vi.fn();
    vi.stubGlobal('fetch', network);
    expect(await check()).toEqual({ enabled: true, status: 'configured' });
    env.VNPAY_SANDBOX_CHECK = true;
    env.VNPAY_URL = 'https://example.com';
    expect((await probeSandbox()).enabled).toBe(false);
    env.VNPAY_HASH_SECRET = '';
    expect(await check()).toMatchObject({ enabled: false, status: 'missing' });
    expect(network).not.toHaveBeenCalled();
  });
  it('blocks redirects off-site and treats a timeout as inconclusive', async () => {
    env.VNPAY_RETURN_URL = env.APP_URL + '/api/payments/vnpay/return';
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(Response.redirect('https://example.com'))
      .mockRejectedValueOnce(new Error('timeout')));
    expect((await probeSandbox()).enabled).toBe(false);
    expect((await probeSandbox()).enabled).toBe(false);
  });
  it('keeps the cart intact for code 71 and retries after the cooldown', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    env.VNPAY_SANDBOX_CHECK = true;
    env.VNPAY_RETURN_URL = env.APP_URL + '/api/payments/vnpay/return';
    const network = vi.fn().mockResolvedValueOnce(Response.redirect(base + 'Payment/Error.html?code=71'))
      .mockResolvedValueOnce(Response.redirect(base + 'Payment/SelectBank.html'));
    vi.stubGlobal('fetch', network);
    const [a, b] = await Promise.all([check(), check()]);
    expect(a).toEqual({ enabled: false, status: 'pending_approval', code: '71' });
    expect(b).toEqual(a);
    const transaction = vi.spyOn(prisma, '$transaction');
    const app = request(createApp());
    const token = jwt.sign({ sub: '3', role: 'CUSTOMER' }, env.JWT_ACCESS_SECRET);
    await app.post('/api/payments/vnpay/create').set('Authorization', 'Bearer ' + token)
      .send({ orderCode: 'GL-DEMO' }).expect(503);
    expect(transaction).not.toHaveBeenCalled();
    vi.setSystemTime(Date.now() + 61000);
    expect((await app.get('/api/payments/vnpay/status')).body).toEqual(a);
    expect(network).toHaveBeenCalledTimes(1);
    expect((await check()).enabled).toBe(true);
    expect(network).toHaveBeenCalledTimes(2);
  });
});
