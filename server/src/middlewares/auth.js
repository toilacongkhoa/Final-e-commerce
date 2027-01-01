import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { ah, HttpError } from '../lib/httpError.js';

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

// A role can change while the access token is still valid.
export const requireManagement = ah(async (req, _res, next) => {
  const account = await prisma.user.findUnique({
    where: { id: req.user.id }, select: { role: true, lockedUntil: true },
  });
  if (!account || account.role !== req.user.role || account.lockedUntil > new Date()) {
    throw new HttpError(403, 'Quyền truy cập đã thay đổi. Vui lòng đăng nhập lại.');
  }
  requireRole('ADMIN', 'STAFF')(req, _res, next);
});
