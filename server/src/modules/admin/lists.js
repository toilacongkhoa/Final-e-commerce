import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../lib/httpError.js';

const pageSize = 10;
const fields = (...names) => Object.fromEntries(names.map((name) => [name, true]));
const orderStatuses = ['PENDING', 'PAID', 'SHIPPING', 'COMPLETED', 'CANCELLED', 'REFUNDED'];
export const roles = ['ADMIN', 'STAFF', 'CUSTOMER'];
const simple = fields('id', 'name');

const resources = {
  products: {
    model: 'product',
    select: {
      ...fields('id', 'name', 'slug', 'sku', 'barcode', 'price', 'salePrice', 'costPrice', 'stock', 'status', 'description',
        'brandId', 'categoryId', 'skinTypes', 'concerns'),
      brand: { select: simple }, category: { select: { ...simple, slug: true } },
      images: { orderBy: { sortOrder: 'asc' }, select: { url: true }, take: 1 },
    },
    search: ['name', 'sku', 'barcode', 'brand.name', 'category.name'],
    sort: ['name', 'brand.name', 'price', 'stock', 'status'],
    filter: ['status', ['ACTIVE', 'HIDDEN']],
    options: async () => ({
      brands: await prisma.brand.findMany({ select: simple, orderBy: { name: 'asc' } }),
      categories: await prisma.category.findMany({ select: simple, where: { children: { none: {} } }, orderBy: { name: 'asc' } }),
    }),
  },
  orders: {
    model: 'order',
    select: {
      ...fields('id', 'code', 'createdAt', 'receiverName', 'paymentMethod', 'subtotal', 'discount', 'shippingFee',
        'total', 'status', 'phone', 'addressLine', 'province', 'giftBag', 'utmSource', 'paidAt'),
      voucher: { select: { code: true } },
      items: { select: { qty: true, unitPrice: true, productName: true, product: { select: { name: true } } } },
    },
    search: ['code', 'receiverName', 'phone', 'province', 'voucher.code'],
    sort: ['code', 'createdAt', 'receiverName', 'paymentMethod', 'total', 'status'],
    filter: ['status', orderStatuses],
    defaultOrder: { createdAt: 'desc' },
  },
  vouchers: {
    model: 'voucher',
    select: { ...fields('id', 'code', 'type', 'value', 'maxDiscount', 'minOrder', 'maxUses', 'usedCount', 'startsAt',
      'endsAt', 'kolId'), kol: { select: simple } },
    search: ['code', 'kol.name'], sort: ['code', 'value', 'minOrder', 'endsAt', 'usedCount'],
    filter: ['type', ['PERCENT', 'FIXED']],
    options: async () => ({ kols: await prisma.kol.findMany({ select: simple, orderBy: { name: 'asc' } }) }),
  },
  kols: {
    model: 'kol', select: { ...fields('id', 'name', 'code', 'platform', 'followers', 'campaignCost', 'commissionRate'),
      vouchers: { select: { code: true } } },
    search: ['name', 'code', 'platform'], sort: ['name', 'code', 'platform', 'followers', 'campaignCost', 'commissionRate'],
    filter: ['platform', ['tiktok', 'instagram', 'youtube', 'facebook']],
  },
  users: {
    model: 'user', select: fields('id', 'fullName', 'email', 'role', 'skinType', 'createdAt'),
    search: ['fullName', 'email'], sort: ['fullName', 'email', 'role', 'createdAt'],
    filter: ['role', roles],
  },
};

function nested(field, value) {
  return field.split('.').reduceRight((obj, key) => ({ [key]: obj }), value);
}

export async function list(resource, { q, filter, sort, direction, page }) {
  if (resource === 'audit-logs') return logs({ q, filter, sort, direction, page });
  if (!Object.hasOwn(resources, resource)) throw new HttpError(404, 'Không tìm thấy trang quản trị');
  const config = resources[resource];
  const [field, allowed] = config.filter;
  if ((filter && !allowed.includes(filter)) || (sort && !config.sort.includes(sort))) {
    throw new HttpError(400, 'Bộ lọc hoặc sắp xếp không hợp lệ');
  }
  const where = {
    ...(filter && { [field]: filter }),
    ...(q && { OR: config.search.map((key) => nested(key, { contains: q })) }),
  };
  const order = sort ? nested(sort, direction) : config.defaultOrder;
  const model = prisma[config.model];
  const [total, items, options] = await Promise.all([
    model.count({ where }),
    model.findMany({ where, select: config.select, orderBy: [...(order ? [order] : []), { id: 'desc' }],
      skip: (page - 1) * pageSize, take: pageSize }),
    config.options?.(),
  ]);
  return { items, total, pageSize, options };
}

// A successful admin login already appears in login_attempts. Do not list it twice.
async function logs({ q, filter, sort, direction, page }) {
  const { sql, empty } = Prisma;
  const order = { createdAt: sql`createdAt`, actor: sql`actor`, action: sql`action` };
  if ((filter && !['SUCCESS', 'FAILED'].includes(filter)) || (sort && !Object.hasOwn(order, sort))) {
    throw new HttpError(400, 'Bộ lọc hoặc sắp xếp không hợp lệ');
  }
  const pattern = '%' + q.replace(/[!%_]/g, '!$&') + '%';
  const source = sql`FROM (
    SELECT CONCAT('login-', id) AS id, 'LOGIN' AS action, email AS actor, ip, created_at AS createdAt,
      IF(success, 'SUCCESS', 'FAILED') AS status, NULL AS target FROM login_attempts
    UNION ALL
    SELECT CONCAT('audit-', a.id), a.action, u.email, a.ip, a.created_at, 'SUCCESS',
      CONCAT_WS(' #', a.entity, a.entity_id)
    FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id WHERE a.action <> 'LOGIN'
    UNION ALL
    SELECT CONCAT('payment-', p.id), 'PAYMENT', u.email, NULL, p.created_at, 'FAILED', o.code
    FROM payments p JOIN orders o ON o.id = p.order_id JOIN users u ON u.id = o.user_id WHERE p.status = 'FAILED'
  ) logs WHERE 1=1
    ${filter ? sql`AND status = ${filter}` : empty}
    ${q ? sql`AND (actor LIKE ${pattern} ESCAPE '!' OR ip LIKE ${pattern} ESCAPE '!'
      OR action LIKE ${pattern} ESCAPE '!' OR target LIKE ${pattern} ESCAPE '!')` : empty}`;
  const [counts, items] = await Promise.all([
    prisma.$queryRaw`SELECT COUNT(*) AS n ${source}`,
    prisma.$queryRaw`SELECT * ${source} ORDER BY ${order[sort || 'createdAt']} ${direction === 'asc' ? sql`ASC` : sql`DESC`},
      id DESC LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`,
  ]);
  return { total: Number(counts[0].n), items, pageSize };
}
