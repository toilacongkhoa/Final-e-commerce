import { prisma } from '../lib/prisma.js';
import { clientIp } from '../lib/request.js';

// Ghi thao tác nhạy cảm: await audit(req, 'UPDATE_PRICE', 'product', id, { from, to })
export const audit = (req, action, entity, entityId, meta, db = prisma) =>
  db.auditLog.create({
    data: {
      userId: req.user?.id ?? null,
      action,
      entity,
      entityId: entityId != null ? String(entityId) : null,
      ip: clientIp(req),
      userAgent: req.get('user-agent')?.slice(0, 300),
      meta,
    },
  });
