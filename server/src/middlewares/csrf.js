import crypto from 'node:crypto';
import { HttpError } from '../lib/httpError.js';

// Double-submit cookie: cookie `csrf_token` (đọc được bằng JS) phải khớp header `X-CSRF-Token`.
// Dùng cho các endpoint xác thực bằng cookie (refresh/logout).
export const issueCsrf = (res) => {
  const token = crypto.randomBytes(24).toString('hex');
  res.cookie('csrf_token', token, { sameSite: 'strict', secure: false, httpOnly: false, path: '/' });
  return token;
};

export const requireCsrf = (req, _res, next) => {
  const cookie = req.cookies?.csrf_token;
  const header = req.get('x-csrf-token');
  if (!cookie || !header || cookie.length !== header.length ||
      !crypto.timingSafeEqual(Buffer.from(cookie), Buffer.from(header))) {
    return next(new HttpError(403, 'CSRF token không hợp lệ'));
  }
  next();
};
