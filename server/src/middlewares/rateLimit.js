import rateLimit from 'express-rate-limit';

const base = { standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Quá nhiều yêu cầu, thử lại sau' } };

export const apiLimiter = rateLimit({ ...base, windowMs: 60_000, limit: 300 });
export const loginLimiter = rateLimit({ ...base, windowMs: 15 * 60_000, limit: 20 });
export const chatLimiter = rateLimit({ ...base, windowMs: 60_000, limit: 10 });
export const eventsLimiter = rateLimit({ ...base, windowMs: 60_000, limit: 120 });
