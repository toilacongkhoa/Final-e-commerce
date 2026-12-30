// Chủ sở hữu: SV3. Mọi endpoint nhận chung bộ lọc ?from=&to=&category=&channel=&skin=
import { Router } from 'express';
import { z } from 'zod';
import * as queries from './queries.js';
import { ah, notImplemented } from '../../lib/httpError.js';
import { requireAuth, requireManagement } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';

const router = Router();
router.use(requireAuth, requireManagement);

export const filterSchema = z.object({
  from: z.coerce.date().default(() => new Date(Date.now() - 90 * 86_400_000)),
  to: z.coerce.date().default(() => new Date()),
  category: z.string().optional(),
  channel: z.string().optional(),
  skin: z.enum(['DRY', 'OILY', 'COMBINATION', 'SENSITIVE', 'NORMAL']).optional(),
}).refine(({ from, to }) => from <= to, { message: 'Khoảng ngày không hợp lệ' });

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
    res.json(await query(req.valid.query));
  }));
}

router.post('/refresh', notImplemented('SV3', 'chạy lại ETL ghi bảng tổng hợp'));

export default router;
