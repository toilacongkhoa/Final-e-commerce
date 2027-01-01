// Chủ sở hữu: SV3. Mọi endpoint nhận chung bộ lọc ?from=&to=&category=&channel=&skin=
import { Router } from 'express';
import { z } from 'zod';
import { reportFilter, kpi, salesTrend, funnel } from './aggregates.js';
import { refreshAnalytics } from '../../jobs/etl.js';
import { ah, notImplemented } from '../../lib/httpError.js';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';

const router = Router();
router.use(requireAuth, requireRole('ADMIN', 'STAFF'));

const day = 86400000;
const localDate = (date) => new Date(new Date(+date + 7 * 3600000).toISOString().slice(0, 10));
const dateInput = z.union([
  z.string().date().transform((s) => new Date(s)),
  z.string().datetime({ offset: true }).transform((s) => localDate(new Date(s))),
]);

export const filterSchema = z.object({
  from: dateInput.optional(),
  to: dateInput.optional(),
  category: z.string().trim().max(191).refine((s) => !/^\d+$/.test(s) || Number(s) <= 2147483647).optional(),
  channel: z.string().trim().toLowerCase().max(191).optional(),
  skin: z.enum(['DRY', 'OILY', 'COMBINATION', 'SENSITIVE', 'NORMAL', 'UNKNOWN']).optional(),
  interval: z.enum(['day', 'week']).default('day'),
}).transform((q) => {
  const to = q.to ?? localDate(new Date());
  return { ...q, to, from: q.from ?? new Date(+to - 89 * day) };
}).refine((q) => q.from <= q.to, { path: ['from'], message: 'Ngày bắt đầu phải trước hoặc bằng ngày kết thúc' });

for (const [path, report] of [['kpi', kpi], ['sales-trend', salesTrend], ['funnel', funnel]]) {
  router.get('/' + path, validate({ query: filterSchema }), ah(async (req, res) => {
    const query = req.valid.query;
    res.json(await report(await reportFilter(query), query.interval));
  }));
}

for (const [path, label] of [
  ['sunburst', 'Sunburst loại da → vấn đề da → danh mục'],
  ['kol-roi', 'ROI KOL'],
  ['repeat-cohort', 'cohort mua lặp lại'],
  ['traffic', 'nguồn traffic ra đơn'],
  ['security', 'giám sát an toàn'],
]) router.get(`/${path}`, notImplemented('SV3', label));

router.post('/refresh', ah(async (_req, res) => {
  res.json({ counts: await refreshAnalytics() });
}));

export default router;
