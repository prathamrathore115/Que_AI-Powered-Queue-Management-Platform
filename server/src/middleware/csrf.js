import { generateRandomToken, getCsrfCookieOptions } from '../utils/security.js';
import { ForbiddenError } from '../utils/errors.js';
import env from '../config/env.js';

export function csrfProtection(req, res, next) {
  // 1. Ensure a CSRF token cookie is present for the client
  let csrfToken = req.cookies?.que_csrf_token;
  if (!csrfToken) {
    csrfToken = generateRandomToken(16);
    res.cookie('que_csrf_token', csrfToken, getCsrfCookieOptions());
  }

  // 2. Safe HTTP methods don't mutate state
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) {
    return next();
  }

  // 3. Skip in test environment if specified, or if request does not use cookies
  if (env.NODE_ENV === 'test' && !req.headers['x-csrf-test-enforce']) {
    return next();
  }

  // Public webhook or unauthenticated initial routes can be exempted if needed
  const exemptedPrefixes = ['/api/v1/auth/register', '/api/v1/auth/login', '/api/v1/dev'];
  if (exemptedPrefixes.some(prefix => req.path.startsWith(prefix))) {
    return next();
  }

  // 4. For state-changing requests, require matching header if cookie is present
  const clientHeader = req.headers['x-csrf-token'];
  if (!clientHeader || clientHeader !== csrfToken) {
    return next(new ForbiddenError('Invalid or missing CSRF token'));
  }

  next();
}
