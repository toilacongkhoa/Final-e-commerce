// Chủ sở hữu: SV1. Đăng ký, đăng nhập, refresh token xoay vòng, đăng xuất.
import { Router } from 'express';
import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env, isProd } from '../../config/env.js';
import { prisma } from '../../lib/prisma.js';
import { HttpError, ah } from '../../lib/httpError.js';
import { clientIp } from '../../lib/request.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth } from '../../middlewares/auth.js';
import { loginLimiter } from '../../middlewares/rateLimit.js';
import { issueCsrf, requireCsrf } from '../../middlewares/csrf.js';
import { audit } from '../../middlewares/audit.js';

const router = Router();
const REFRESH_COOKIE = 'refresh_token';
const MAX_FAILS = 5;
const LOCK_MINUTES = 15;

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
const publicUser = (u) => ({ id: u.id, email: u.email, fullName: u.fullName, role: u.role, skinType: u.skinType });

const signAccess = (user) =>
  jwt.sign({ sub: String(user.id), role: user.role }, env.JWT_ACCESS_SECRET, { expiresIn: env.JWT_ACCESS_TTL });

async function issueTokens(res, user) {
  const raw = crypto.randomBytes(48).toString('hex');
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: sha256(raw),
      expiresAt: new Date(Date.now() + env.JWT_REFRESH_TTL_DAYS * 86_400_000),
    },
  });
  res.cookie(REFRESH_COOKIE, raw, {
    httpOnly: true,
    sameSite: 'strict',
    secure: isProd && env.APP_URL.startsWith('https'),
    path: '/api/auth',
    maxAge: env.JWT_REFRESH_TTL_DAYS * 86_400_000,
  });
  issueCsrf(res);
  return { accessToken: signAccess(user), user: publicUser(user) };
}

const registerSchema = z.object({
  email: z.string().email().max(120).transform((s) => s.toLowerCase()),
  password: z.string().min(8).max(72),
  fullName: z.string().trim().min(2).max(80),
  phone: z.string().regex(/^0\d{9}$/).optional(),
});

router.post('/register', loginLimiter, validate({ body: registerSchema }), ah(async (req, res) => {
  const { email, password, fullName, phone } = req.valid.body;
  if (await prisma.user.findUnique({ where: { email } })) throw new HttpError(409, 'Email đã được sử dụng');
  const user = await prisma.user.create({
    data: { email, fullName, phone, passwordHash: await bcrypt.hash(password, 12) },
  });
  res.status(201).json(await issueTokens(res, user));
}));

const loginSchema = z.object({
  email: z.string().email().transform((s) => s.toLowerCase()),
  password: z.string().min(1).max(72),
});

router.post('/login', loginLimiter, validate({ body: loginSchema }), ah(async (req, res) => {
  const { email, password } = req.valid.body;
  const ip = clientIp(req);
  const user = await prisma.user.findUnique({ where: { email } });

  if (user?.lockedUntil && user.lockedUntil > new Date()) {
    throw new HttpError(423, `Tài khoản tạm khóa đến ${user.lockedUntil.toLocaleTimeString('vi-VN')}`);
  }

  const ok = user ? await bcrypt.compare(password, user.passwordHash) : false;
  await prisma.loginAttempt.create({ data: { email, ip, success: ok } });

  if (!ok) {
    if (user) {
      const since = new Date(Date.now() - LOCK_MINUTES * 60_000);
      const fails = await prisma.loginAttempt.count({ where: { email, success: false, createdAt: { gte: since } } });
      if (fails >= MAX_FAILS) {
        await prisma.user.update({ where: { id: user.id }, data: { lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) } });
      }
    }
    throw new HttpError(401, 'Email hoặc mật khẩu không đúng');
  }

  // TODO(SV1, tuần 3): nếu user.role === 'ADMIN' && user.totpSecret thì yêu cầu mã 2FA trước khi cấp token
  if (user.role !== 'CUSTOMER') {
    req.user = { id: user.id, role: user.role };
    await audit(req, 'LOGIN', 'user', user.id);
  }
  res.json(await issueTokens(res, user));
}));

router.post('/refresh', requireCsrf, ah(async (req, res) => {
  const raw = req.cookies?.[REFRESH_COOKIE];
  if (!raw) throw new HttpError(401, 'Thiếu refresh token');
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash: sha256(raw) }, include: { user: true } });
  if (!stored || stored.revokedAt || stored.expiresAt < new Date()) throw new HttpError(401, 'Phiên đăng nhập hết hạn');
  // Xoay vòng: thu hồi token cũ, cấp token mới
  await prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });
  res.json(await issueTokens(res, stored.user));
}));

router.post('/logout', requireCsrf, ah(async (req, res) => {
  const raw = req.cookies?.[REFRESH_COOKIE];
  if (raw) await prisma.refreshToken.updateMany({ where: { tokenHash: sha256(raw), revokedAt: null }, data: { revokedAt: new Date() } });
  res.clearCookie(REFRESH_COOKIE, { path: '/api/auth' });
  res.status(204).end();
}));

router.get('/me', requireAuth, ah(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) throw new HttpError(404, 'Không tìm thấy người dùng');
  res.json(publicUser(user));
}));

export default router;
