import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..', '..', '..');

dotenv.config({ path: path.join(projectRoot, '.env') });

export type NodeEnv = 'development' | 'production' | 'test';

export interface EnvConfig {
  port: number;
  nodeEnv: NodeEnv;
  databasePath: string;
  corsOrigin: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  adminEmail: string;
  adminName: string;
  adminPassword: string;
  viewerEmail: string;
  viewerName: string;
  viewerPassword: string;
}

function parseNodeEnv(value: string | undefined): NodeEnv {
  if (value === 'production' || value === 'test') {
    return value;
  }
  return 'development';
}

export function loadEnv(overrides: Partial<NodeJS.ProcessEnv> = {}): EnvConfig {
  const raw = { ...process.env, ...overrides };
  const nodeEnv = parseNodeEnv(raw.NODE_ENV);
  const port = Number(raw.PORT || 4000);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT environment variable: ${raw.PORT}`);
  }

  const jwtSecret =
    raw.JWT_SECRET ||
    (nodeEnv === 'production' ? '' : 'dev-only-medcore-jwt-secret-change-in-prod');

  if (nodeEnv === 'production' && jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be set to at least 32 characters in production');
  }

  const defaultDbPath =
    nodeEnv === 'test'
      ? ':memory:'
      : path.join(projectRoot, 'backend', 'data', 'medcore.sqlite');

  const databasePath = raw.DATABASE_PATH
    ? raw.DATABASE_PATH === ':memory:'
      ? ':memory:'
      : path.resolve(projectRoot, raw.DATABASE_PATH)
    : defaultDbPath;

  return {
    port,
    nodeEnv,
    databasePath,
    corsOrigin: raw.CORS_ORIGIN || 'http://localhost:3000',
    jwtSecret,
    jwtExpiresIn: raw.JWT_EXPIRES_IN || '8h',
    adminEmail: raw.ADMIN_EMAIL || 'admin@medcore.in',
    adminName: raw.ADMIN_NAME || 'Platform Admin',
    adminPassword: raw.ADMIN_PASSWORD || 'MedCoreAdmin!2026',
    viewerEmail: raw.VIEWER_EMAIL || 'viewer@medcore.in',
    viewerName: raw.VIEWER_NAME || 'Ops Viewer',
    viewerPassword: raw.VIEWER_PASSWORD || 'MedCoreViewer!2026',
  };
}

export const env = loadEnv();
