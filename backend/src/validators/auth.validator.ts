import { NextFunction, Request, Response } from 'express';
import { FieldError, ValidationError } from '../utils/errors.ts';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLogin(req: Request, _res: Response, next: NextFunction): void {
  const body = req.body as Record<string, unknown> | undefined;
  const errors: FieldError[] = [];

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    next(new ValidationError('Request body must be a JSON object'));
    return;
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
    errors.push({ field: 'email', message: 'A valid email address is required' });
  }

  if (!password || password.length < 6 || password.length > 128) {
    errors.push({
      field: 'password',
      message: 'Password must be between 6 and 128 characters',
    });
  }

  if (errors.length > 0) {
    next(new ValidationError('Validation failed', errors));
    return;
  }

  req.body = { email, password };
  next();
}
