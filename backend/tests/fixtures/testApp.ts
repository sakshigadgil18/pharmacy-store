import http from 'node:http';
import { AddressInfo } from 'node:net';
import { DatabaseSync } from 'node:sqlite';
import { AppOptions, createApp } from '../../src/app.ts';
import { initDatabase } from '../../src/config/database.ts';
import { EnvConfig, loadEnv } from '../../src/config/env.ts';

export interface TestContext {
  baseUrl: string;
  db: DatabaseSync;
  config: EnvConfig;
  close: () => Promise<void>;
}

export async function createTestServer(
  options: AppOptions = {},
): Promise<TestContext> {
  const config = loadEnv({
    NODE_ENV: 'test',
    DATABASE_PATH: ':memory:',
    JWT_SECRET: 'test-secret-key-at-least-32-chars-long',
    JWT_EXPIRES_IN: '1h',
  });

  const db = initDatabase(config);
  const app = createApp(db, config, options);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });

  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;

  return {
    baseUrl,
    db,
    config,
    close: async () => {
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
      db.close();
    },
  };
}
