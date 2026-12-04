import { NextFunction, Request, Response } from 'express';
import { UserRepository } from '../repositories/user.repository.ts';
import { UserRole, verifyJwt } from '../utils/crypto.ts';
import { ForbiddenError, UnauthorizedError } from '../utils/errors.ts';

export function createAuthenticateMiddleware(
  jwtSecret: string,
  userRepo: UserRepository,
) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next(new UnauthorizedError('Missing or invalid Authorization header'));
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    const payload = verifyJwt(token, jwtSecret);
    if (!payload) {
      next(new UnauthorizedError('Invalid or expired access token'));
      return;
    }

    const activeUser = userRepo.findActiveById(payload.sub);
    if (!activeUser) {
      next(new UnauthorizedError('User account is inactive or no longer exists'));
      return;
    }

    req.user = {
      id: activeUser.id,
      email: activeUser.email,
      name: activeUser.name,
      role: activeUser.role,
    };
    next();
  };
}

export function authorize(allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError());
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new ForbiddenError('You do not have permission to perform this action'));
      return;
    }

    next();
  };
}
