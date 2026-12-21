import { HttpError } from '../lib/httpError.js';

// validate({ body: zodSchema, query: zodSchema, params: zodSchema })
export const validate = (schemas) => (req, _res, next) => {
  for (const key of ['body', 'query', 'params']) {
    if (!schemas[key]) continue;
    const result = schemas[key].safeParse(req[key]);
    if (!result.success) return next(new HttpError(400, 'Dữ liệu không hợp lệ', result.error.flatten()));
    req.valid = { ...req.valid, [key]: result.data };
  }
  next();
};
