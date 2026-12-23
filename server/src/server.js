// Entry point: DB connect -> HTTP server start -> SIGINT/SIGTERM par graceful shutdown.
// `npm run dev` aur `npm start` yahin se chalte hain.

import app from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';

async function start() {
  await connectDatabase();
  const server = app.listen(env.PORT, () => logger.info({ port: env.PORT }, 'Server listening'));
  let shuttingDown = false;

  async function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, 'Graceful shutdown started');
    server.close(async (error) => {
      if (error) {
        logger.error({ err: error }, 'HTTP server close failed');
        process.exitCode = 1;
      }
      try {
        await disconnectDatabase();
      } catch (disconnectError) {
        logger.error({ err: disconnectError }, 'Database disconnect failed');
        process.exitCode = 1;
      }
    });
  }

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((error) => {
  logger.fatal({ err: error }, 'Server startup failed');
  process.exitCode = 1;
});
