import { HttpError } from '../lib/httpError.js';
import { isProd } from '../config/env.js';

export const notFound = (_req, _res, next) => next(new HttpError(404, 'Không tìm thấy'));

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, _next) => {
  const status = err instanceof HttpError ? err.status : 500;
  if (status >= 500) req.log?.error(err);
  res.status(status).json({
    error: status >= 500 && isProd ? 'Lỗi máy chủ' : err.message,
    ...(err.details ? { details: err.details } : {}),
  });
};
