import { env } from './config/env.js';
import { createApp } from './app.js';
import { startJobs } from './jobs/index.js';

const app = createApp();
const server = app.listen(env.PORT, () => {
  console.log(`API: http://localhost:${env.PORT}/api/health`);
});
startJobs({ debug: () => {}, info: console.log });

const shutdown = () => server.close(() => process.exit(0));
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
