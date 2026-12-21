import crypto from 'node:crypto';

export const clientIp = (req) => req.ip || req.socket?.remoteAddress || 'unknown';

// Không lưu IP thô trong bảng events, chỉ lưu hash
export const hashIp = (ip) => crypto.createHash('sha256').update(`glowlab:${ip}`).digest('hex').slice(0, 32);

export const deviceType = (ua = '') => {
  if (/ipad|tablet/i.test(ua)) return 'tablet';
  if (/mobi|android|iphone/i.test(ua)) return 'mobile';
  return 'desktop';
};
