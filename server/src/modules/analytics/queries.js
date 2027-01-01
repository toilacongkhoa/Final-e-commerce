import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { cohorts, funnel, partnerStats, skinTree, trend } from './reports.js';

const { sql, empty } = Prisma;
const source = sql`COALESCE(NULLIF(o.utm_source, ''), 'direct')`;
const sale = sql`o.status IN ('PAID', 'SHIPPING', 'COMPLETED')`;

function orderScope({ channel, category, skin }) {
  const itemFilter = category || skin ? sql`AND EXISTS (
    SELECT 1 FROM order_items i JOIN products p ON p.id = i.product_id
    JOIN categories c ON c.id = p.category_id
    LEFT JOIN categories parent ON parent.id = c.parent_id
    WHERE i.order_id = o.id
    ${category ? sql`AND (c.slug = ${category} OR parent.slug = ${category})` : empty}
    ${skin ? sql`AND JSON_CONTAINS(p.skin_types, JSON_QUOTE(${skin}))` : empty}
  )` : empty;
  return sql`${sale} ${channel ? sql`AND ${source} = ${channel}` : empty} ${itemFilter}`;
}

function inPeriod(filters) {
  return sql`${orderScope(filters)} AND o.created_at BETWEEN ${filters.from} AND ${filters.to}`;
}

function eventScope({ from, to, channel }) {
  return sql`created_at BETWEEN ${from} AND ${to}
    ${channel ? sql`AND COALESCE(NULLIF(utm_source, ''), 'direct') = ${channel}` : empty}`;
}

export async function kpi(filters) {
  const [[totals], [visits]] = await Promise.all([
    prisma.$queryRaw`
      SELECT COALESCE(SUM(t.revenue), 0) AS revenue, COALESCE(SUM(t.orders), 0) AS orders,
        COUNT(*) AS customers, COUNT(CASE WHEN t.orders > 1 THEN 1 END) AS returning
      FROM (SELECT o.user_id, SUM(o.total) AS revenue, COUNT(*) AS orders
        FROM orders o WHERE ${inPeriod(filters)} GROUP BY o.user_id) t`,
    prisma.$queryRaw`SELECT COUNT(DISTINCT session_id) AS sessions FROM events
      WHERE event_name = 'page_view' AND ${eventScope(filters)}`,
  ]);
  const orders = Number(totals.orders);
  const revenue = Number(totals.revenue);
  const customers = Number(totals.customers);
  const sessions = Number(visits.sessions);
  return {
    revenue, orders, customers, sessions,
    aov: orders ? Math.round(revenue / orders) : 0,
    conversionRate: sessions ? orders / sessions : 0,
    repeatRate: customers ? Number(totals.returning) / customers : 0,
  };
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
    SELECT ${source} AS channel, SUM(o.total) AS revenue, COUNT(*) AS orders
    FROM orders o WHERE ${inPeriod(filters)} GROUP BY 1 ORDER BY revenue DESC`;
  return rows.map(({ channel, orders, revenue }) => ({ channel, orders: Number(orders), revenue: Number(revenue) }));
}

export async function sunburst(filters) {
  const rows = await prisma.$queryRaw`SELECT o.id, o.total FROM orders o WHERE ${inPeriod(filters)} ORDER BY o.id`;
  if (!rows.length) return [];
  const items = await prisma.orderItem.findMany({
    where: { orderId: { in: rows.map(({ id }) => id) } },
    select: { orderId: true, unitPrice: true, qty: true, product: {
      select: { skinTypes: true, concerns: true, category: { select: { name: true } } },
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
      WHERE ${inPeriod(filters)} AND v.kol_id IS NOT NULL
      GROUP BY o.id, o.total, v.kol_id
    ) t ON k.id = t.kol_id
    GROUP BY k.id ORDER BY revenue DESC, k.id`;
  return partnerStats(rows);
}

export async function security({ from, to, channel }) {
  const [logins, payments] = await Promise.all([
    prisma.$queryRaw`
      SELECT HOUR(created_at + INTERVAL 7 HOUR) AS hour, COUNT(*) AS n
      FROM login_attempts WHERE success = 0 AND created_at BETWEEN ${from} AND ${to} GROUP BY 1`,
    prisma.$queryRaw`
      SELECT HOUR(p.created_at + INTERVAL 7 HOUR) AS hour, COUNT(*) AS n
      FROM payments p JOIN orders o ON p.order_id = o.id
      WHERE p.status = 'FAILED' AND p.created_at BETWEEN ${from} AND ${to}
      ${channel ? sql`AND ${source} = ${channel}` : empty} GROUP BY 1`,
  ]);
  const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, logins: 0, payments: 0 }));
  for (const row of logins) hours[Number(row.hour)].logins = Number(row.n);
  for (const row of payments) hours[Number(row.hour)].payments = Number(row.n);
  return hours;
}
