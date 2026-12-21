// Chủ sở hữu: SV3. Mọi endpoint nhận chung bộ lọc ?from=&to=&category=&channel=&skin=
// Mẫu: /kpi đã làm để làm khuôn cho các endpoint còn lại.
import { Router } from 'express';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { ah, notImplemented } from '../../lib/httpError.js';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';

const router = Router();
router.use(requireAuth, requireRole('ADMIN', 'STAFF'));

export const filterSchema = z.object({
  from: z.coerce.date().default(() => new Date(Date.now() - 90 * 86_400_000)),
  to: z.coerce.date().default(() => new Date()),
  category: z.string().optional(),
  channel: z.string().optional(),
  skin: z.enum(['DRY', 'OILY', 'COMBINATION', 'SENSITIVE', 'NORMAL']).optional(),
});

router.get('/kpi', validate({ query: filterSchema }), ah(async (req, res) => {
  const { from, to, channel } = req.valid.query;
  // TODO(SV3): áp dụng bộ lọc category/skin (join order_items → products)
  const channelSql = channel ? Prisma.sql`AND o.utm_source = ${channel}` : Prisma.empty;
  const [row] = await prisma.$queryRaw`
    SELECT COALESCE(SUM(o.total), 0) AS revenue,
           COUNT(*) AS orders,
           COALESCE(ROUND(AVG(o.total)), 0) AS aov,
           COUNT(DISTINCT o.user_id) AS customers
    FROM orders o
    WHERE o.status IN ('PAID','SHIPPING','COMPLETED')
      AND o.created_at BETWEEN ${from} AND ${to} ${channelSql}`;
  const sessions = await prisma.$queryRaw`
    SELECT COUNT(DISTINCT session_id) AS n FROM events
    WHERE event_name = 'page_view' AND created_at BETWEEN ${from} AND ${to}`;
  // MySQL trả SUM là Decimal, COUNT là BigInt: đổi hết sang Number trước khi trả JSON
  const orders = Number(row.orders);
  const n = Number(sessions[0].n);
  res.json({
    revenue: Number(row.revenue),
    orders,
    aov: Number(row.aov),
    customers: Number(row.customers),
    conversionRate: n ? orders / n : 0,
  });
}));

for (const [path, label] of [
  ['sales-trend', 'xu hướng doanh thu'],
  ['sunburst', 'Sunburst loại da → vấn đề da → danh mục'],
  ['funnel', 'phễu chuyển đổi'],
  ['kol-roi', 'ROI KOL'],
  ['repeat-cohort', 'cohort mua lặp lại'],
  ['traffic', 'nguồn traffic ra đơn'],
  ['security', 'giám sát an toàn'],
]) router.get(`/${path}`, notImplemented('SV3', label));

router.post('/refresh', notImplemented('SV3', 'chạy lại ETL ghi bảng tổng hợp'));

export default router;
