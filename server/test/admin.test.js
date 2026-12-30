import { describe, it, expect, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { env } from '../src/config/env.js';
import { prisma } from '../src/lib/prisma.js';
import admin from '../src/modules/admin/admin.routes.js';
import { changeOrder } from '../src/modules/admin/orders.js';
import { errorHandler } from '../src/middlewares/errorHandler.js';

vi.mock('../src/lib/prisma.js', () => ({
  prisma: { user: { findUnique: vi.fn() }, $transaction: vi.fn() },
}));

const app = express().use(express.json()).use('/admin', admin).use(errorHandler);
const token = (role) => 'Bearer ' + jwt.sign({ sub: '17', role }, env.JWT_ACCESS_SECRET);

describe('Admin access', () => {
  it('requires login and rechecks the current role', async () => {
    await request(app).get('/admin/users').expect(401);
    prisma.user.findUnique.mockResolvedValue({ role: 'CUSTOMER' });
    await request(app).get('/admin/users').set('Authorization', token('CUSTOMER')).expect(403);
    await request(app).get('/admin/users').set('Authorization', token('ADMIN')).expect(403);
  });

  it('rejects staff account changes and invalid filters before querying records', async () => {
    prisma.user.findUnique.mockResolvedValue({ role: 'STAFF' });
    await request(app).delete('/admin/users/2').set('Authorization', token('STAFF')).expect(403);
    await request(app).get('/admin/users?sort=passwordHash').set('Authorization', token('STAFF')).expect(400);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('does not accept payment or total changes from a status form', async () => {
    prisma.user.findUnique.mockResolvedValue({ role: 'ADMIN' });
    await request(app).patch('/admin/orders/5').set('Authorization', token('ADMIN'))
      .send({ status: 'SHIPPING', total: 0 }).expect(400);
    await request(app).patch('/admin/orders/5').set('Authorization', token('ADMIN'))
      .send({ status: 'PAID' }).expect(400);
  });
});

describe('Order transitions', () => {
  it('does not ship pending online payments or reopen completed orders', async () => {
    const order = { findUniqueOrThrow: vi.fn() };
    for (const status of ['PENDING', 'COMPLETED', 'CANCELLED']) {
      order.findUniqueOrThrow.mockResolvedValue({ status, paymentMethod: 'VNPAY', paidAt: null });
      await expect(changeOrder({ order }, 3, { status: 'SHIPPING' })).rejects.toMatchObject({ status: 409 });
    }
  });

  it('records COD collection only on a successful transition', async () => {
    const order = {
      findUniqueOrThrow: vi.fn().mockResolvedValue({ status: 'SHIPPING', paymentMethod: 'COD', paidAt: null }),
      updateMany: vi.fn().mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 }),
    };
    const payment = { findFirst: vi.fn().mockResolvedValue({ id: 20 }), update: vi.fn() };
    await changeOrder({ order, payment }, 5, { status: 'COMPLETED' });
    expect(payment.update).toHaveBeenCalledWith({ where: { id: 20 }, data: { status: 'SUCCESS' } });
    await expect(changeOrder({ order, payment }, 5, { status: 'COMPLETED' })).rejects.toMatchObject({ status: 409 });
    expect(payment.update).toHaveBeenCalledTimes(1);
  });
});
