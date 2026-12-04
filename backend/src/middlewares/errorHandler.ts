import { NextFunction, Request, Response } from 'express';
import { logger } from '../config/logger.ts';
import { AppError, NotFoundError } from '../utils/errors.ts';

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new NotFoundError(`Route not found: ${req.method} ${req.originalUrl}`));
}

export function createErrorHandler(nodeEnv: string) {
  return (err: unknown, req: Request, res: Response, _next: NextFunction): void => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({
        success: false,
        message: 'Malformed JSON request body',
        code: 'VALIDATION_ERROR',
      });
      return;
    }

    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        success: false,
        message: err.message,
        code: err.code,
        ...(err.errors && err.errors.length > 0 ? { errors: err.errors } : {}),
      });
      return;
    }

    logger.error('unhandled_error', {
      method: req.method,
      path: req.originalUrl,
      userId: req.user?.id ?? null,
      error: err instanceof Error ? err.message : String(err),
      ...(nodeEnv !== 'production' && err instanceof Error ? { stack: err.stack } : {}),
    });

    res.status(500).json({
      success: false,
      message: 'Internal server error',
      code: 'INTERNAL_ERROR',
    });
  };
}
