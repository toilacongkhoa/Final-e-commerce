import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import { env, isProd, sandboxUrls } from './config/env.js';
import { apiLimiter } from './middlewares/rateLimit.js';
import { errorHandler, notFound } from './middlewares/errorHandler.js';
import { seoRoutes, serveSpa } from './middlewares/seo.js';
import authRoutes from './modules/auth/auth.routes.js';
import productRoutes from './modules/products/products.routes.js';
import eventRoutes from './modules/events/events.routes.js';
import quizRoutes from './modules/quiz/quiz.routes.js';
import paymentRoutes from './modules/payments/payments.routes.js';
import adminRouter from './modules/admin/admin.routes.js';
import analyticsRoutes from './modules/analytics/analytics.routes.js';
import { cartRouter, ordersRouter, vouchersRouter } from './modules/checkout/checkout.routes.js';
import { invoiceRouter, verifyRouter } from './modules/invoices/invoices.js';
import { chatRouter } from './modules/chat/chat.routes.js';
import { ingredientsRouter } from './modules/ingredients/ingredients.routes.js';
import { prisma } from './lib/prisma.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        'img-src': ["'self'", 'data:', 'blob:', 'https:'],
        'script-src': ["'self'"],
        'connect-src': ["'self'"],
        'form-action': ["'self'", ...sandboxUrls.filter(url => url === env.VNPAY_URL).map(url => new URL(url).origin)],
      },
    },
  }));
  if (!isProd) app.use(cors({ origin: env.APP_URL, credentials: true }));
  if (env.NODE_ENV !== 'test') app.use(pinoHttp({
    level: isProd ? 'info' : 'warn',
    autoLogging: { ignore: (req) => req.url.startsWith('/assets') },
    serializers: {
      req: req => ({ id: req.id, method: req.method, path: req.url.split('?')[0] }),
      res: res => ({ statusCode: res.statusCode }),
    },
  }));
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.get('/api/health', async (_req, res) => {
    await prisma.$queryRaw`SELECT 1`;
    res.set('Cache-Control', 'no-store').json({
      status: 'ok', time: new Date().toISOString(), revision: process.env.GLOWLAB_REVISION,
    });
  });

  app.use('/api', apiLimiter);
  app.use('/api/auth', authRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/quiz', quizRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/cart', cartRouter);
  app.use('/api/orders', invoiceRouter, ordersRouter);
  app.use('/api/vouchers', vouchersRouter);
  app.use('/api/chat', chatRouter);
  app.use('/api/ingredients', ingredientsRouter);
  app.use('/api/verify', verifyRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api', notFound);

  app.use(seoRoutes());
  const here = path.dirname(fileURLToPath(import.meta.url));
  app.use(serveSpa(path.resolve(here, '../../client/dist')));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
