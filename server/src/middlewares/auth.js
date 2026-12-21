import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { HttpError } from '../lib/httpError.js';

const readUser = (req) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;
  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET);
    return { id: Number(payload.sub), role: payload.role };
  } catch {
    return null;
  }
};

export const optionalAuth = (req, _res, next) => {
  req.user = readUser(req);
  next();
};

export const requireAuth = (req, _res, next) => {
  req.user = readUser(req);
  if (!req.user) return next(new HttpError(401, 'Cần đăng nhập'));
  next();
};

export const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user) return next(new HttpError(401, 'Cần đăng nhập'));
  if (!roles.includes(req.user.role)) return next(new HttpError(403, 'Không có quyền'));
  next();
};
