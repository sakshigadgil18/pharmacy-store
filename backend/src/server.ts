import { createApp } from './app.ts';
import { initDatabase } from './config/database.ts';
import { env } from './config/env.ts';
import { logger } from './config/logger.ts';

const db = initDatabase(env);
const app = createApp(db, env);

const server = app.listen(env.port, () => {
  logger.info('server_started', {
    port: env.port,
    nodeEnv: env.nodeEnv,
    databasePath: env.databasePath,
  });
});

function shutdown(signal: string): void {
  logger.info('server_shutting_down', { signal });
  server.close(() => {
    db.close();
    logger.info('server_stopped');
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
