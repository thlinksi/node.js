import { NextFunction, Request, Response } from 'express';
import { Error as MongooseError } from 'mongoose';
import { ZodError } from 'zod';
import { AppError } from './AppError';

interface DuplicateKeyError extends Error {
  code: 11000;
  keyValue?: Record<string, unknown>;
}

function isDuplicateKeyError(err: Error): err is DuplicateKeyError {
  return 'code' in err && err.code === 11000;
}

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Validation failed',
      details: err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
    return;
  }
  if (err instanceof MongooseError.ValidationError) {
    res.status(400).json({
      error: 'Validation failed',
      details: Object.values(err.errors).map((error) => ({
        path: error.path,
        message: error.message,
      })),
    });
    return;
  }
  if (err instanceof MongooseError.CastError) {
    const field = err.path === '_id' ? 'id' : err.path;
    res.status(400).json({ error: `Invalid ${field}` });
    return;
  }
  if (isDuplicateKeyError(err)) {
    res.status(409).json({
      error: 'Book already exists',
      details: err.keyValue,
    });
    return;
  }
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ error: 'Invalid JSON' });
    return;
  }
  res.status(500).json({ error: 'Internal server error' });
}
