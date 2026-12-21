// Chủ sở hữu: SV2 (client) + SV3 (dữ liệu). Nhận batch sự kiện từ tracker.js.
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { ah } from '../../lib/httpError.js';
import { clientIp, deviceType, hashIp } from '../../lib/request.js';
import { optionalAuth } from '../../middlewares/auth.js';
import { eventsLimiter } from '../../middlewares/rateLimit.js';
import { validate } from '../../middlewares/validate.js';

// Danh sách sự kiện đã chốt trong docs/THIET_KE_HE_THONG.md mục 4.
// `purchase` KHÔNG nhận từ client: server ghi khi thanh toán thành công.
export const CLIENT_EVENTS = [
  'page_view', 'product_view', 'quiz_start', 'quiz_complete', 'chat_message',
  'barcode_scan', 'add_to_cart', 'begin_checkout', 'apply_voucher',
];

const str = (n) => z.string().max(n).optional().nullable();
const eventSchema = z.object({
  name: z.enum(CLIENT_EVENTS),
  sessionId: z.string().min(8).max(64),
  productId: z.number().int().positive().optional().nullable(),
  path: str(300),
  referrer: str(300),
  utmSource: str(60),
  utmMedium: str(60),
  utmCampaign: str(80),
  props: z.record(z.any()).optional(),
  ts: z.number().int().optional(),
});

const router = Router();

router.post('/', eventsLimiter, optionalAuth, validate({ body: z.object({ events: z.array(eventSchema).min(1).max(50) }) }), ah(async (req, res) => {
  const ipHash = hashIp(clientIp(req));
  const device = deviceType(req.get('user-agent'));
  const now = Date.now();
  await prisma.event.createMany({
    data: req.valid.body.events.map((e) => ({
      sessionId: e.sessionId,
      userId: req.user?.id ?? null,
      eventName: e.name,
      productId: e.productId ?? null,
      pagePath: e.path,
      referrer: e.referrer,
      utmSource: e.utmSource,
      utmMedium: e.utmMedium,
      utmCampaign: e.utmCampaign,
      deviceType: device,
      ipHash,
      props: e.props,
      // chấp nhận ts của client nếu lệch < 10 phút, tránh giả mạo thời gian
      createdAt: e.ts && Math.abs(now - e.ts) < 600_000 ? new Date(e.ts) : new Date(now),
    })),
  });
  res.status(202).json({ accepted: req.valid.body.events.length });
}));

export default router;
