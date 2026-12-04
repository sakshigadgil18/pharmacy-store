import express, { Express } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { EnvConfig } from './config/env.ts';
import { AuditController } from './controllers/audit.controller.ts';
import { AuthController } from './controllers/auth.controller.ts';
import { FacilityController } from './controllers/facility.controller.ts';
import { PlansController } from './controllers/plans.controller.ts';
import { createAuthenticateMiddleware } from './middlewares/auth.ts';
import { createErrorHandler, notFoundHandler } from './middlewares/errorHandler.ts';
import { createRateLimiter } from './middlewares/rateLimiter.ts';
import { requestLogger } from './middlewares/requestLogger.ts';
import { createCorsMiddleware, securityHeaders } from './middlewares/security.ts';
import { AuditRepository } from './repositories/audit.repository.ts';
import { FacilityRepository } from './repositories/facility.repository.ts';
import { UserRepository } from './repositories/user.repository.ts';
import { createAuditRouter } from './routes/audit.routes.ts';
import { createAuthRouter } from './routes/auth.routes.ts';
import { createFacilityRouter } from './routes/facility.routes.ts';
import { createHealthRouter } from './routes/health.routes.ts';
import { createPlansRouter } from './routes/plans.routes.ts';
import { AuditService } from './services/audit.service.ts';
import { AuthService } from './services/auth.service.ts';
import { FacilityService } from './services/facility.service.ts';

export interface AppOptions {
  enableRateLimit?: boolean;
}

export function createApp(
  db: DatabaseSync,
  config: EnvConfig,
  options: AppOptions = {},
): Express {
  const app = express();
  app.disable('x-powered-by');

  const rateLimitEnabled =
    options.enableRateLimit ?? config.nodeEnv !== 'test';

  const generalRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 300,
    enabled: rateLimitEnabled,
  });

  const loginRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 20,
    enabled: rateLimitEnabled,
  });

  app.use(securityHeaders);
  app.use(createCorsMiddleware(config.corsOrigin));
  app.use(express.json({ limit: '100kb' }));
  app.use(requestLogger);
  app.use('/api', generalRateLimiter);

  // Repositories
  const userRepo = new UserRepository(db);
  const facilityRepo = new FacilityRepository(db);
  const auditRepo = new AuditRepository(db);

  // Services
  const authService = new AuthService(userRepo, config);
  const facilityService = new FacilityService(db, facilityRepo, auditRepo);
  const auditService = new AuditService(auditRepo);

  // Controllers
  const authController = new AuthController(authService);
  const plansController = new PlansController();
  const facilityController = new FacilityController(facilityService);
  const auditController = new AuditController(auditService);

  // Auth middleware
  const authenticate = createAuthenticateMiddleware(config.jwtSecret, userRepo);

  // API v1 routes
  app.use('/api/v1/health', createHealthRouter(db));
  app.use(
    '/api/v1/auth',
    createAuthRouter(authController, authenticate, loginRateLimiter),
  );
  app.use('/api/v1/plans', createPlansRouter(plansController, authenticate));
  app.use(
    '/api/v1/facilities',
    createFacilityRouter(facilityController, authenticate),
  );
  app.use('/api/v1/audit-logs', createAuditRouter(auditController, authenticate));

  if (config.nodeEnv === 'production') {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const distDir = path.resolve(__dirname, '..', '..', 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    if (fs.existsSync(indexHtml)) {
      app.use(express.static(distDir));
      app.get(/^(?!\/api).*/, (_req, res) => {
        res.sendFile(indexHtml);
      });
    }
  }

  app.use(notFoundHandler);
  app.use(createErrorHandler(config.nodeEnv));

  return app;
}
