import { describe, it, expect, vi } from 'vitest';
import { requestId, errorHandler, notFoundHandler, validate } from '../../src/middleware/common.js';
import { AppError } from '../../src/utils/errors.js';
import { z } from 'zod';

describe('Common Middleware', () => {
  describe('requestId', () => {
    it('generates a uuid if no X-Request-Id header is provided', () => {
      const req = { headers: {} };
      const res = { setHeader: vi.fn() };
      const next = vi.fn();

      requestId(req, res, next);

      expect(req.id).toBeDefined();
      expect(typeof req.id).toBe('string');
      expect(res.setHeader).toHaveBeenCalledWith('X-Request-Id', req.id);
      expect(next).toHaveBeenCalled();
    });

    it('reuses existing X-Request-Id header when present', () => {
      const existingId = 'req-custom-12345';
      const req = { headers: { 'x-request-id': existingId } };
      const res = { setHeader: vi.fn() };
      const next = vi.fn();

      requestId(req, res, next);

      expect(req.id).toBe(existingId);
      expect(res.setHeader).toHaveBeenCalledWith('X-Request-Id', existingId);
      expect(next).toHaveBeenCalled();
    });
  });

  describe('notFoundHandler', () => {
    it('returns a 404 response with error envelope', () => {
      const req = { method: 'GET', originalUrl: '/api/v1/unknown', id: 'req-404' };
      const res = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn(),
      };

      notFoundHandler(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Route GET /api/v1/unknown not found',
          requestId: 'req-404',
        },
      });
    });
  });

  describe('errorHandler', () => {
    it('handles operational AppError properly', () => {
      const err = new AppError('Forbidden action', 403, 'FORBIDDEN');
      const req = { id: 'test-req-id' };
      const res = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn(),
      };
      const next = vi.fn();

      errorHandler(err, req, res, next);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Forbidden action',
          fieldErrors: undefined,
          requestId: 'test-req-id',
        },
      });
    });
  });

  describe('validate middleware', () => {
    const testSchema = z.object({
      name: z.string().min(2),
      email: z.string().email(),
    });

    it('calls next() when body passes validation', () => {
      const req = {
        body: { name: 'Alice', email: 'alice@example.com' },
      };
      const res = {};
      const next = vi.fn();

      validate(testSchema, 'body')(req, res, next);

      expect(next).toHaveBeenCalled();
      expect(req.validatedBody).toEqual({ name: 'Alice', email: 'alice@example.com' });
    });

    it('returns 400 with field errors when body fails validation', () => {
      const req = {
        body: { name: 'A', email: 'not-an-email' },
        id: 'val-req-id',
      };
      const res = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn(),
      };
      const next = vi.fn();

      validate(testSchema, 'body')(req, res, next);

      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: 'VALIDATION_ERROR',
            requestId: 'val-req-id',
          }),
        })
      );
    });
  });
});
