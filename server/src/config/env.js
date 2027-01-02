import { z } from 'zod';

export const sandboxUrls = [
  'https://sandbox.vnpaytest.vn/paymentv2/vpcpay.html',
  'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html',
];

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(8080),
  APP_URL: z.string().url().default('http://localhost:5173'),
  DATABASE_URL: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(8),
  JWT_REFRESH_SECRET: z.string().min(8),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL_DAYS: z.coerce.number().default(7),
  VNPAY_SANDBOX_CHECK: z.enum(['true', 'false']).default('false').transform(v => v === 'true'),
  VNPAY_TMN_CODE: z.string().default(''),
  VNPAY_HASH_SECRET: z.string().default(''),
  VNPAY_URL: z.string().default(sandboxUrls[0]),
  VNPAY_RETURN_URL: z.string().default('http://localhost:8080/api/payments/vnpay/return'),
  INVOICE_SECRET: z.string().default(''),
  AI_PROVIDER: z.enum(['gemini', 'agy']).default('gemini'),
  AGY_SOCKET: z.string().min(1).default('/run/glowlab/agy.sock'),
  GEMINI_API_KEY: z.string().default(''),
  GEMINI_MODEL: z.string().default('gemini-flash-lite-latest'),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('Biến môi trường không hợp lệ:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export const isProd = env.NODE_ENV === 'production';
