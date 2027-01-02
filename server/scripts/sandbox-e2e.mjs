// Run with a local, seeded glowlab_qa database only. No HTTP calls to a payment gateway.
import assert from 'node:assert/strict';
import { randomUUID, createHmac } from 'node:crypto';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { env, sandboxUrls } from '../src/config/env.js';

const db = new URL(env.DATABASE_URL);
assert.equal(db.hostname, '127.0.0.1');
assert.equal(db.pathname, '/glowlab_qa');
assert.equal(env.VNPAY_TMN_CODE, 'TESTCODE');
assert.ok(env.VNPAY_HASH_SECRET);
assert.equal(env.VNPAY_SANDBOX_CHECK, false);
assert.equal(new URL(env.APP_URL).hostname, '127.0.0.1');
const app = request(createApp());
const sessionId = randomUUID();
const recipient = { name: 'Demo Sandbox', email: 'demo@example.com', address: '123 Test',
  ward: 'Test', city: 'Test', phone: '0900000000' };

async function login(name, password) {
  const { body } = await app.post('/api/auth/login').send({ email: name + '@glowlab.local', password }).expect(200);
  return 'Bearer ' + body.accessToken;
}
function signed(params) {
  const q = new URLSearchParams(params);
  q.sort();
  q.set('vnp_SecureHash', createHmac('sha512', env.VNPAY_HASH_SECRET).update(q.toString()).digest('hex'));
  return q.toString();
}

try {
  const user = await login('khach', process.env.SEED_CUSTOMER);
  const admin = await login('admin', process.env.SEED_ADMIN);
  const get = path => app.get('/api/' + path).set('Authorization', user);
  const post = (path, body) => app.post('/api/' + path).set('Authorization', user).send(body);
  await get('analytics/kpi').expect(403);
  const { body: quiz } = await post('quiz/submit', { sessionId,
    answers: { q1: 'b', q2: 'b', q3: 'c', q4: 'b', q5: 'c', q6: 'c', q7: 'a', concerns: ['acne'] } }).expect(200);
  assert.equal(quiz.skinType, 'OILY');
  const items = quiz.routine.map(step => ({ id: step.items[0].id, qty: 1 }));
  assert.equal(items.length, 5);
  await get('products/barcode/8930000000019').expect(200);
  console.log('Quiz, routine, barcode, roles OK');

  async function checkout(method) {
    const cart = (await get('cart').expect(200)).body;
    const { body: { revision } } = await app.put('/api/cart').set('Authorization', user)
      .send({ sessionId, revision: cart.revision, items }).expect(200);
    await post('vouchers/validate', { items, code: 'INVALID' }).expect(400);
    const { body: expected } = await post('vouchers/validate', { items, code: 'LINH10' }).expect(200);
    assert.equal(expected.discount, 100000);
    const body = { method, revision, code: 'LINH10', sessionId, recipient, expected };
    const path = method === 'COD' ? 'orders' : 'payments/vnpay/create';
    const status = method === 'COD' ? 201 : 200;
    const order = (await post(path, body).expect(status)).body;
    assert.equal((await post(path, body).expect(status)).body.code, order.code);
    return { ...order, total: expected.total };
  }

  const online = await checkout('VNPAY');
  const link = new URL(online.url);
  assert.ok(sandboxUrls.includes(link.origin + link.pathname));
  assert.equal(link.origin + link.pathname, env.VNPAY_URL);
  assert.equal(link.searchParams.get('vnp_ReturnUrl'), env.VNPAY_RETURN_URL);
  const params = { vnp_TmnCode: env.VNPAY_TMN_CODE, vnp_TxnRef: link.searchParams.get('vnp_TxnRef'),
    vnp_Amount: String(online.total * 100), vnp_ResponseCode: '00', vnp_TransactionStatus: '00' };
  const ipn = '/api/payments/vnpay/ipn?';
  const callback = signed(params);
  const back = '/api/payments/vnpay/return?' + callback;
  assert.equal((await app.get(ipn + signed({ ...params, vnp_Amount: '100' }))).body.RspCode, '04');
  const [first, second] = await Promise.all([app.get(ipn + callback), app.get(ipn + callback)]);
  assert.deepEqual([first.body.RspCode, second.body.RspCode].sort(), ['00', '02']);
  await app.get(back).expect(303).expect('Location', env.APP_URL + '/thanh-toan/ket-qua?ma=' + online.code);
  assert.equal((await get('orders/' + online.code)).body.status, 'PAID');
  assert.equal(await prisma.event.count({ where: { sessionId, eventName: 'purchase' } }), 1);
  console.log('Simulated VNPAY, duplicate IPN, return and purchase OK');

  const cod = await checkout('COD');
  const listing = await app.get('/api/admin/orders').query({ q: cod.code }).set('Authorization', admin).expect(200);
  const order = listing.body.items.find(row => row.code === cod.code);
  await get('orders/' + cod.code + '/invoice.pdf').expect(409);
  for (const status of ['SHIPPING', 'COMPLETED']) {
    await app.patch('/api/admin/orders/' + order.id).set('Authorization', admin).send({ status }).expect(200);
  }
  assert.equal(await prisma.event.count({ where: { sessionId, eventName: 'purchase' } }), 2);
  console.log('COD checkout, voucher, shipping and completion OK');

  for (const { code, total } of [online, cod]) {
    const pdf = await get('orders/' + code + '/invoice.pdf').expect(200);
    const data = pdf.body.toString('latin1');
    assert.ok(data.startsWith('%PDF-'));
    const url = new URL(data.match(/http:\/\/127\.0\.0\.1:\d+\/verify\/GL-[A-Z0-9]+\?key=[\w-]+/)[0]);
    const verify = await app.get('/api' + url.pathname + url.search).expect(200);
    assert.equal(verify.body.total, total);
    await app.get('/api' + url.pathname + '?key=invalid').expect(404);
  }
  console.log('Invoice PDFs and verification links OK');
} finally { await prisma.$disconnect(); }
