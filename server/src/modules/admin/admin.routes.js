import { Router } from 'express';
import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import { prisma } from '../../lib/prisma.js';
import { ah, HttpError } from '../../lib/httpError.js';
import { requireAuth, requireManagement, requireRole } from '../../middlewares/auth.js';
import { audit } from '../../middlewares/audit.js';
import { validate } from '../../middlewares/validate.js';
import { CONCERN_IDS } from '../quiz/questions.js';
import { list, roles } from './lists.js';
import { changeOrder } from './orders.js';

const router = Router();
router.use(requireAuth, requireManagement);
const admin = requireRole('ADMIN');
const params = z.object({ id: z.coerce.number().int().positive() });
const query = z.object({
  page: z.coerce.number().int().min(1).max(1000000).default(1),
  q: z.string().trim().max(120).default(''),
  filter: z.string().max(40).optional(),
  sort: z.string().max(40).optional(),
  direction: z.enum(['asc', 'desc']).default('desc'),
});

router.get('/:resource', validate({ query }), ah(async (req, res) => {
  res.json(await list(req.params.resource, req.valid.query));
}));

const number = z.number().int().min(0).max(2147483647);
const positive = number.min(1);
const name = z.string().trim().min(1).max(120);
const code = z.string().trim().regex(/^[a-zA-Z0-9_-]{2,60}$/);
const product = z.object({
  name, brandId: positive, categoryId: positive,
  price: positive, costPrice: number, salePrice: positive.nullable(), stock: number,
  description: z.string().trim().max(5000),
  status: z.enum(['ACTIVE', 'HIDDEN']),
  skinTypes: z.array(z.enum(['DRY','NORMAL','OILY','COMBINATION','SENSITIVE'])).max(5),
  concerns: z.array(z.enum(CONCERN_IDS)).max(CONCERN_IDS.length),
}).strict().refine((row) => row.salePrice == null || row.salePrice <= row.price,
  { message: 'Giá ưu đãi không được lớn hơn giá bán.' });
const voucher = z.object({
  code: code.toUpperCase(), type: z.enum(['PERCENT', 'FIXED']), value: positive, minOrder: number,
  maxDiscount: positive.nullable(), maxUses: positive.nullable(), kolId: positive.nullable(),
  startsAt: z.coerce.date(), endsAt: z.coerce.date(),
}).strict().refine((row) => row.type !== 'PERCENT' || row.value <= 100,
  { message: 'Mức giảm không được vượt quá 100%.' })
  .refine((row) => row.endsAt > row.startsAt, { message: 'Thời gian kết thúc phải sau thời gian bắt đầu.' });
const kol = z.object({
  name, code, platform: z.enum(['tiktok', 'instagram', 'youtube', 'facebook']),
  followers: number, campaignCost: number, commissionRate: z.number().min(0).max(1),
}).strict();
const user = z.object({ fullName: name, email: z.string().trim().email().max(120).toLowerCase(), role: z.enum(roles) }).strict();

function write(action, entity, handler) {
  return ah(async (req, res) => {
    try {
      const record = await prisma.$transaction(async (db) => {
        const { id, meta } = await handler(db, req.valid.params?.id, req.valid.body, req.user);
        await audit(req, action, entity, id, meta, db);
        return { id };
      });
      res.status(req.method === 'POST' ? 201 : 200).json(record);
    } catch (error) {
      if (error.code === 'P2002') throw new HttpError(409, 'Email, mã hoặc tên định danh đã tồn tại.');
      if (error.code === 'P2003') throw new HttpError(409, 'Dữ liệu đang được liên kết hoặc không còn tồn tại.');
      if (error.code === 'P2025') throw new HttpError(404, 'Không tìm thấy bản ghi.');
      throw error;
    }
  });
}

router.post('/products', admin, validate({ body: z.object({
  sku: code, barcode: z.string().regex(/^\d{8,14}$/), product,
}).strict() }), write('CREATE_PRODUCT', 'product', (db, _, { product, sku, barcode }) => {
  const base = product.name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replaceAll('đ', 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return db.product.create({ data: { ...product, sku, barcode, slug: (base || 'sp') + '-' + randomUUID().slice(0, 8) } });
}));

router.patch('/products/:id', validate({ params, body: z.union([product, z.object({ stock: number }).strict()]) }),
  write('UPDATE_PRODUCT', 'product', async (db, id, data, actor) => {
    if (actor.role !== 'ADMIN' && Object.keys(data).length !== 1) throw new HttpError(403, 'Nhân viên chỉ được chỉnh tồn kho.');
    const before = await db.product.findUniqueOrThrow({ where: { id }, select: { price: true, stock: true, status: true } });
    const updated = await db.product.update({ where: { id }, data, select: { price: true, stock: true, status: true } });
    return { id, meta: { before, updated } };
  }));

router.patch('/orders/:id', validate({ params, body: z.object({
  status: z.enum(['SHIPPING', 'COMPLETED', 'CANCELLED']),
}).strict() }), write('UPDATE_ORDER', 'order', changeOrder));

router.post('/vouchers', admin, validate({ body: voucher }),
  write('CREATE_VOUCHER', 'voucher', (db, _, data) => db.voucher.create({ data })));
router.patch('/vouchers/:id', admin, validate({ params, body: voucher }),
  write('UPDATE_VOUCHER', 'voucher', async (db, id, data) => {
    const existing = await db.voucher.findUniqueOrThrow({ where: { id }, select: { usedCount: true, kolId: true, code: true } });
    if (data.maxUses != null && data.maxUses < existing.usedCount) throw new HttpError(409, 'Giới hạn thấp hơn số lượt đã dùng.');
    if ((data.kolId !== existing.kolId || data.code !== existing.code) && await db.order.count({ where: { voucherId: id } })) {
      throw new HttpError(409, 'Không thể đổi mã hoặc KOL của voucher đã có đơn hàng.');
    }
    return db.voucher.update({ where: { id }, data });
  }));
router.delete('/vouchers/:id', admin, validate({ params }),
  write('DELETE_VOUCHER', 'voucher', async (db, id) => {
    if (await db.order.count({ where: { voucherId: id } })) throw new HttpError(409, 'Voucher đã có đơn hàng. Bạn có thể chỉnh hạn sử dụng.');
    return db.voucher.delete({ where: { id } });
  }));

router.post('/kols', admin, validate({ body: kol }),
  write('CREATE_KOL', 'kol', (db, _, data) => db.kol.create({ data })));
router.patch('/kols/:id', admin, validate({ params, body: kol }),
  write('UPDATE_KOL', 'kol', (db, id, data) => db.kol.update({ where: { id }, data })));
router.delete('/kols/:id', admin, validate({ params }),
  write('DELETE_KOL', 'kol', async (db, id) => {
    if (await db.voucher.count({ where: { kolId: id } })) throw new HttpError(409, 'Đối tác vẫn còn liên kết voucher.');
    return db.kol.delete({ where: { id } });
  }));

router.post('/users', admin, validate({ body: user.extend({ password: z.string().min(8).max(72) }) }),
  write('CREATE_USER', 'user', async (db, _, { password, ...data }) =>
    db.user.create({ data: { ...data, passwordHash: await bcrypt.hash(password, 12) }, select: { id: true } })));
router.patch('/users/:id', admin, validate({ params, body: user }),
  write('UPDATE_USER', 'user', async (db, id, data, actor) => {
    if (id === actor.id) throw new HttpError(409, 'Không thể tự sửa tài khoản đang quản trị.');
    const previous = await db.user.findUniqueOrThrow({ where: { id }, select: { role: true, email: true } });
    if (previous.role !== data.role || previous.email !== data.email) {
      await db.refreshToken.deleteMany({ where: { userId: id } });
    }
    await db.user.update({ where: { id }, data });
    return { id, meta: { previousRole: previous.role, role: data.role } };
  }));
router.delete('/users/:id', admin, validate({ params }),
  write('DELETE_USER', 'user', async (db, id, _, actor) => {
    if (id === actor.id) throw new HttpError(409, 'Không thể tự xóa tài khoản đang quản trị.');
    const linked = await db.user.findUniqueOrThrow({ where: { id }, select: { _count: true } });
    if (Object.values(linked._count).some(Boolean)) throw new HttpError(409, 'Không thể xóa tài khoản có dữ liệu liên kết.');
    return db.user.delete({ where: { id }, select: { id: true } });
  }));

export default router;
