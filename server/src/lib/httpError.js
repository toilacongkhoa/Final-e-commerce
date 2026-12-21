export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const notImplemented = (owner, feature) => (_req, res) =>
  res.status(501).json({ error: `Chưa làm: ${feature}`, owner });

// Bọc handler async để lỗi chuyển sang errorHandler
export const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
