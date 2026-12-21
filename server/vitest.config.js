import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'mysql://root:glowlab@localhost:3307/glowlab',
      JWT_ACCESS_SECRET: 'test-access-secret',
      JWT_REFRESH_SECRET: 'test-refresh-secret',
      VNPAY_TMN_CODE: 'TESTCODE',
      VNPAY_HASH_SECRET: 'TESTSECRET',
    },
  },
});
