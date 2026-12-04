import { RequestHandler, Router } from 'express';
import { AuthController } from '../controllers/auth.controller.ts';
import { validateLogin } from '../validators/auth.validator.ts';

export function createAuthRouter(
  controller: AuthController,
  authenticate: RequestHandler,
  loginRateLimiter: RequestHandler,
): Router {
  const router = Router();

  router.post('/login', loginRateLimiter, validateLogin, controller.login);
  router.get('/me', authenticate, controller.me);

  return router;
}
