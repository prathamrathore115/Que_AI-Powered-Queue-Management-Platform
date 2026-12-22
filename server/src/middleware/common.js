import { v4 as uuidv4 } from 'uuid';
import { logger } from '../utils/logger.js';

/**
 * Attach a unique request ID to every request for tracing.
 */
export function requestId(req, res, next) {
  req.id = req.headers['x-request-id'] || uuidv4();
  res.setHeader('X-Request-Id', req.id);
  next();
}

/**
 * Request logging middleware — logs method, url, status, duration.
 * Never logs passwords, tokens, or PII.
 */
export function requestLogger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info('request', {
      requestId: req.id,
      method: req.method,
      url: req.originalUrl.split('?')[0].replace(/(\/tracker\/|\/invitations\/)[^/]+/, '$1[redacted]'),
      status: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
    });
  });
  next();
}

/**
 * Validate request body/query/params with a Zod schema.
 * Returns 400 with field errors on failure.
 */
export function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const fieldErrors = {};
      for (const issue of result.error.issues) {
        const path = issue.path.join('.');
        if (!fieldErrors[path]) fieldErrors[path] = [];
        fieldErrors[path].push(issue.message);
      }
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Validation failed',
          fieldErrors,
          requestId: req.id,
        },
      });
    }
    req[source === 'body' ? 'validatedBody' : source === 'query' ? 'validatedQuery' : 'validatedParams'] = result.data;
    next();
  };
}

/**
 * Global error handler — consistent error envelope.
 * Never leaks stack traces in production.
 */
export function errorHandler(err, req, res, _next) {
  // Zod validation errors
  if (err.name === 'ZodError') {
    const fieldErrors = {};
    for (const issue of err.issues) {
      const path = issue.path.join('.');
      if (!fieldErrors[path]) fieldErrors[path] = [];
      fieldErrors[path].push(issue.message);
    }
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        fieldErrors,
        requestId: req.id,
      },
    });
  }

  // Mongoose validation errors
  if (err.name === 'ValidationError' && err.errors) {
    const fieldErrors = {};
    for (const [field, e] of Object.entries(err.errors)) {
      fieldErrors[field] = [e.message];
    }
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        fieldErrors,
        requestId: req.id,
      },
    });
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'unknown';
    return res.status(409).json({
      success: false,
      error: {
        code: 'CONFLICT',
        message: `A record with this ${field} already exists`,
        requestId: req.id,
      },
    });
  }

  // Operational AppError
  if (err.isOperational) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        fieldErrors: err.fieldErrors || undefined,
        requestId: req.id,
      },
    });
  }

  // Unexpected errors — log full stack, return generic message
  logger.error('Unhandled error', {
    requestId: req.id,
    error: err.message,
    stack: err.stack,
  });

  res.status(500).json({
    success: false,
    error: {
      code: 'SERVER_ERROR',
      message: 'An unexpected error occurred',
      requestId: req.id,
    },
  });
}

/**
 * 404 handler for unmatched routes.
 */
export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found`,
      requestId: req.id,
    },
  });
}
