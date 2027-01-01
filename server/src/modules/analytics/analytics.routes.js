// Chủ sở hữu: SV3. Mọi endpoint nhận chung bộ lọc ?from=&to=&category=&channel=&skin=
import { Router } from 'express';
import { z } from 'zod';
import { reportFilter, kpi, salesTrend, funnel } from './aggregates.js';
import { refreshAnalytics } from '../../jobs/etl.js';
import * as queries from './queries.js';
import { ah } from '../../lib/httpError.js';
import { requireAuth, requireManagement } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';

const router = Router();
router.use(requireAuth, requireManagement);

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
  concern: z.string().trim().max(64).optional(),
  kol: z.string().trim().max(100).optional(),
  skin: z.enum(['DRY', 'OILY', 'COMBINATION', 'SENSITIVE', 'NORMAL', 'UNKNOWN']).optional(),
  view: z.enum(['dashboard', 'aggregate']).optional(),
  interval: z.enum(['day', 'week']).default('day'),
}).transform((q) => {
  const to = q.to ?? localDate(new Date());
  return { ...q, to, from: q.from ?? new Date(+to - 89 * day) };
}).refine((q) => q.from <= q.to, { path: ['from'], message: 'Ngày bắt đầu phải trước hoặc bằng ngày kết thúc' });

const aggregates = { kpi, 'sales-trend': salesTrend, funnel };
router.get('/options', ah(async (_req, res) => res.json(await queries.options())));
const reports = {
  kpi: queries.kpi,
  'sales-trend': queries.salesTrend,
  traffic: queries.traffic,
  sunburst: queries.sunburst,
  funnel: queries.conversionFunnel,
  'repeat-cohort': queries.repeatCohort,
  'kol-roi': queries.kolRoi,
  security: queries.security,
};

for (const [path, query] of Object.entries(reports)) {
  router.get('/' + path, validate({ query: filterSchema }), ah(async (req, res) => {
    const filters = req.valid.query;
    if (aggregates[path] && filters.view !== 'dashboard') {
      const where = await reportFilter(filters);
      return res.json(await aggregates[path](where, filters.interval));
    }
    // Live dashboard queries use UTC timestamps and their original chart response formats.
    const from = new Date(+filters.from - 7 * 3600000);
    const to = new Date(+filters.to + day - 7 * 3600000 - 1);
    res.json(await query({ ...filters, from, to }));
  }));
}

router.post('/refresh', ah(async (_req, res) => {
  res.json({ counts: await refreshAnalytics() });
}));

export default router;
