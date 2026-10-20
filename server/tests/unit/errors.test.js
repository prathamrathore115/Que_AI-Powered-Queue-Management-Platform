import { describe, it, expect } from 'vitest';
import {
  AppError,
  ValidationError,
  AuthenticationError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  RateLimitError,
} from '../../src/utils/errors.js';

describe('Application Errors', () => {
  it('creates AppError with correct defaults', () => {
    const err = new AppError('Something went wrong');
    expect(err.message).toBe('Something went wrong');
    expect(err.statusCode).toBe(500);
    expect(err.code).toBe('SERVER_ERROR');
    expect(err.isOperational).toBe(true);
    expect(err.fieldErrors).toBeNull();
  });

  it('creates ValidationError with status 400', () => {
    const fieldErrors = { email: ['Invalid email'] };
    const err = new ValidationError('Invalid input', fieldErrors);
    expect(err.statusCode).toBe(400);
    expect(err.code).toBe('VALIDATION_ERROR');
    expect(err.fieldErrors).toEqual(fieldErrors);
  });

  it('creates AuthenticationError with status 401', () => {
    const err = new AuthenticationError();
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe('UNAUTHENTICATED');
  });

  it('creates ForbiddenError with status 403', () => {
    const err = new ForbiddenError();
    expect(err.statusCode).toBe(403);
    expect(err.code).toBe('FORBIDDEN');
  });

  it('creates NotFoundError with status 404', () => {
    const err = new NotFoundError('Queue not found');
    expect(err.statusCode).toBe(404);
    expect(err.code).toBe('NOT_FOUND');
    expect(err.message).toBe('Queue not found');
  });

  it('creates ConflictError with status 409', () => {
    const err = new ConflictError('Slot already booked');
    expect(err.statusCode).toBe(409);
    expect(err.code).toBe('CONFLICT');
  });

  it('creates RateLimitError with status 429', () => {
    const err = new RateLimitError();
    expect(err.statusCode).toBe(429);
    expect(err.code).toBe('RATE_LIMITED');
  });
});
