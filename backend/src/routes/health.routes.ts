import { Request, Response, Router } from 'express';
import { DatabaseSync } from 'node:sqlite';

export function createHealthRouter(db: DatabaseSync): Router {
  const router = Router();

  router.get('/', (_req: Request, res: Response) => {
    try {
      db.prepare('SELECT 1 AS ok').get();
      res.status(200).json({
        success: true,
        data: {
          status: 'ok',
          database: 'connected',
          timestamp: new Date().toISOString(),
        },
      });
    } catch {
      res.status(503).json({
        success: false,
        message: 'Database connectivity check failed',
        code: 'SERVICE_UNAVAILABLE',
      });
    }
  });

  return router;
}
