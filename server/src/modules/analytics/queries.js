import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { cohorts, funnel, partnerStats, skinTree, trend, summarizeKpi } from './reports.js';

const { sql, empty } = Prisma;
const source = sql`COALESCE(NULLIF(o.utm_source, ''), 'direct')`;
const sale = sql`o.status IN ('PAID', 'SHIPPING', 'COMPLETED')`;

export async function options() {
  const [categories, kols] = await Promise.all([
    prisma.category.findMany({ select: { slug: true, name: true }, orderBy: { name: 'asc' } }),
    prisma.kol.findMany({ select: { code: true, name: true }, orderBy: { name: 'asc' } }),
  ]);
  return { categories, kols };
}

function productScope({ category, skin, concern }) {
  return sql`1=1
    ${category ? sql`AND (c.slug = ${category} OR parent.slug = ${category})` : empty}
    ${skin ? sql`AND JSON_CONTAINS(p.skin_types, JSON_QUOTE(${skin}))` : empty}
    ${concern ? sql`AND JSON_CONTAINS(p.concerns, JSON_QUOTE(${concern}))` : empty}`;
}

function dimensions(filters) {
  const { channel, category, skin, concern, kol } = filters;
  const itemFilter = category || skin || concern ? sql`AND EXISTS (
    SELECT 1 FROM order_items i JOIN products p ON p.id = i.product_id
    JOIN categories c ON c.id = p.category_id
    LEFT JOIN categories parent ON parent.id = c.parent_id
    WHERE i.order_id = o.id AND ${productScope(filters)}
  )` : empty;
  return sql`${channel ? sql`AND ${source} = ${channel}` : empty} ${itemFilter}
    ${kol ? sql`AND o.voucher_id IN (SELECT v.id FROM vouchers v JOIN kols k ON k.id=v.kol_id WHERE k.code=${kol})` : empty}`;
}

function orderScope(filters) {
  return sql`${sale} ${dimensions(filters)}`;
}

function inPeriod(filters) {
  return sql`${orderScope(filters)} AND o.created_at BETWEEN ${filters.from} AND ${filters.to}`;
}

function eventScope(filters) {
  const { from, to, channel, kol, category, skin, concern } = filters;
  return sql`created_at BETWEEN ${from} AND ${to}
    ${channel ? sql`AND COALESCE(NULLIF(utm_source, ''), 'direct') = ${channel}` : empty}
    ${kol ? sql`AND utm_campaign = ${kol}` : empty}
    ${category || skin || concern ? sql`AND session_id IN (
      SELECT ev.session_id FROM events ev JOIN products p ON p.id=ev.product_id
      JOIN categories c ON c.id=p.category_id LEFT JOIN categories parent ON parent.id=c.parent_id
      WHERE ev.created_at BETWEEN ${from} AND ${to} AND ${productScope(filters)})` : empty}`;
}

export async function kpi(filters) {
  const duration = filters.to - filters.from + 1;
  const start = new Date(+filters.from - duration);
  const range = { ...filters, from: start };
  const [orders, visits] = await Promise.all([
    prisma.$queryRaw`SELECT o.created_at AS atTime, o.total, o.user_id AS userId
      FROM orders o WHERE ${inPeriod(range)}`,
    prisma.$queryRaw`SELECT MIN(created_at) AS atTime FROM events WHERE event_name='page_view'
      AND ${eventScope(range)} GROUP BY session_id, created_at >= ${filters.from}`,
  ]);
  return summarizeKpi(orders, visits, filters);
}

export async function salesTrend(filters) {
  const rows = await prisma.$queryRaw`
    SELECT DATE_FORMAT(o.created_at + INTERVAL 7 HOUR, '%Y-%m-%d') AS date,
      SUM(o.total) AS revenue, COUNT(*) AS orders
    FROM orders o WHERE ${inPeriod(filters)} GROUP BY 1 ORDER BY 1`;
  return trend(rows, filters);
}

export async function traffic(filters) {
  const rows = await prisma.$queryRaw`
    SELECT ${source} AS channel, DATE_FORMAT(o.created_at + INTERVAL 7 HOUR, '%Y-%m-%d') AS date,
      SUM(o.total) AS revenue, COUNT(*) AS orders
    FROM orders o WHERE ${inPeriod(filters)} GROUP BY 1, 2 ORDER BY 2`;
  const groups = new Map();
  for (const row of rows) {
    if (!groups.has(row.channel)) groups.set(row.channel, []);
    groups.get(row.channel).push(row);
  }
  return [...groups].map(([channel, daily]) => ({
    channel, orders: daily.reduce((n, r) => n + Number(r.orders), 0),
    revenue: daily.reduce((n, r) => n + Number(r.revenue), 0),
    points: trend(daily, filters).points,
  })).sort((a, b) => b.revenue - a.revenue);
}

export async function sunburst(filters) {
  const rows = await prisma.$queryRaw`SELECT o.id, o.total FROM orders o WHERE ${inPeriod(filters)} ORDER BY o.id`;
  if (!rows.length) return [];
  const items = await prisma.orderItem.findMany({
    where: { orderId: { in: rows.map(({ id }) => id) } },
    select: { orderId: true, unitPrice: true, qty: true, product: {
      select: { name: true, slug: true, skinTypes: true, concerns: true, category: { select: { name: true, slug: true } } },
    } },
    orderBy: { productId: 'asc' },
  });
  const orders = new Map(rows.map(({ id, total }) => [id, { total, items: [] }]));
  for (const item of items) orders.get(item.orderId).items.push(item);
  return skinTree(orders.values());
}

export async function conversionFunnel(filters) {
  const events = await prisma.$queryRaw`
    SELECT session_id AS sessionId, event_name AS eventName
    FROM events WHERE ${eventScope(filters)}
      AND event_name IN ('page_view','product_view','quiz_complete','add_to_cart','begin_checkout','purchase')
    ORDER BY created_at, id`;
  return funnel(events);
}

export async function repeatCohort(filters) {
  const rows = await prisma.$queryRaw`
    WITH sales AS (
      SELECT o.user_id, o.created_at, MIN(o.created_at) OVER (PARTITION BY o.user_id) AS first_at
      FROM orders o WHERE ${orderScope(filters)} AND o.created_at <= ${filters.to}
    )
    SELECT DATE_FORMAT(first_at + INTERVAL 7 HOUR, '%Y-%m') AS firstMonth,
      DATE_FORMAT(created_at + INTERVAL 7 HOUR, '%Y-%m') AS activeMonth,
      COUNT(DISTINCT user_id) AS customers
    FROM sales WHERE first_at >= ${filters.from} GROUP BY 1, 2 ORDER BY 1, 2`;
  return cohorts(rows, filters.to);
}

export async function kolRoi(filters) {
  // Aggregate cost per order before joining, so a multi-item sale is counted once.
  const rows = await prisma.$queryRaw`
    SELECT k.id, k.code, k.name, k.platform, k.campaign_cost AS campaignCost,
      k.commission_rate AS commissionRate, COUNT(t.id) AS orders,
      COALESCE(SUM(t.total), 0) AS revenue, COALESCE(SUM(t.cost), 0) AS cost
    FROM kols k LEFT JOIN (
      SELECT o.id, o.total, v.kol_id, SUM(i.qty * i.unit_cost) AS cost
      FROM orders o JOIN vouchers v ON o.voucher_id = v.id
      LEFT JOIN order_items i ON i.order_id = o.id
      WHERE ${inPeriod(filters)} AND o.paid_at IS NOT NULL AND v.kol_id IS NOT NULL
      GROUP BY o.id, o.total, v.kol_id
    ) t ON k.id = t.kol_id
    GROUP BY k.id ORDER BY revenue DESC, k.id`;
  return partnerStats(rows);
}

export async function security(filters) {
  const { from, to } = filters;
  const [logins, payments, cancellations, coupons] = await Promise.all([
    prisma.$queryRaw`
      SELECT ip, created_at AS atTime FROM login_attempts
      WHERE success = 0 AND created_at BETWEEN ${from} AND ${to} ORDER BY created_at`,
    prisma.$queryRaw`
      SELECT o.code, t.status, t.created_at AS atTime, t.signature_valid AS valid
      FROM payments t JOIN orders o ON t.order_id = o.id
      WHERE t.created_at BETWEEN ${from} AND ${to} ${dimensions(filters)} ORDER BY t.created_at`,
    prisma.$queryRaw`
      SELECT o.code, COALESCE(o.cancelled_at,o.created_at) AS atTime FROM orders o
      WHERE o.status='CANCELLED' AND COALESCE(o.cancelled_at,o.created_at) BETWEEN ${from} AND ${to}
      ${dimensions(filters)} ORDER BY atTime`,
    prisma.$queryRaw`
      SELECT props->>'$.code' AS code, props->>'$.success' AS success, created_at AS atTime
      FROM events WHERE event_name='apply_voucher' AND ${eventScope(filters)} ORDER BY created_at`,
  ]);
  const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, logins: 0, payments: 0, attempts: 0, cancellations: 0 }));
  const groups = new Map();
  const hourOf = (time) => (time.getUTCHours() + 7) % 24;
  function record(kind, key, atTime, detail, orderCode) {
    const hour = hourOf(atTime);
    const date = new Date(+atTime + 7 * 3600000).toISOString().slice(0, 10);
    const id = JSON.stringify([kind, key, date, hour]);
    if (!groups.has(id)) groups.set(id, { kind, key, date, hour, logs: [] });
    groups.get(id).logs.push({ atTime, detail, orderCode });
  }
  for (const { ip, atTime } of logins) {
    hours[hourOf(atTime)].logins++;
    record('login', ip, atTime, 'Đăng nhập thất bại');
  }
  for (const { code, status, valid, atTime } of payments) {
    const row = hours[hourOf(atTime)];
    row.attempts++;
    if (status === 'FAILED') row.payments++;
    if (status === 'FAILED' || valid === false) {
      record('payment', 'Thanh toán', atTime, code + (valid === false ? ' · Sai chữ ký' : ' · Thất bại'), code);
    }
  }
  for (const { code, atTime } of cancellations) {
    hours[hourOf(atTime)].cancellations++;
    record('cancel', 'Hủy đơn', atTime, code);
  }
  for (const { code, success, atTime } of coupons) {
    record('voucher', code ?? '—', atTime, success === 'true' ? 'Áp mã thành công' : 'Áp mã thất bại');
  }
  const incidents = [...groups.values()].filter((g) => g.logs.length >= 2 || g.kind === 'payment')
    .sort((a, b) => b.logs.length - a.logs.length || b.logs[0].atTime - a.logs[0].atTime);
  return { hours, incidents };
}
