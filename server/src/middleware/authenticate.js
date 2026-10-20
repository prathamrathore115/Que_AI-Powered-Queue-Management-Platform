import { verifyAccessToken } from '../utils/security.js';
import { AuthenticationError, ForbiddenError } from '../utils/errors.js';
import User from '../models/User.js';

export async function authenticate(req, res, next) {
  try {
    let token = null;

    // 1. Check HTTP-only cookie first
    if (req.cookies && req.cookies.que_access_token) {
      token = req.cookies.que_access_token;
    }
    // 2. Check Authorization header
    else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      throw new AuthenticationError('Authentication required');
    }

    const decoded = verifyAccessToken(token);
    if (!decoded || !decoded.userId) {
      throw new AuthenticationError('Invalid or expired token');
    }

    const user = await User.findById(decoded.userId);
    if (!user) {
      throw new AuthenticationError('User no longer exists');
    }

    if (!user.isActive) {
      throw new ForbiddenError('Account has been deactivated');
    }

    req.user = user;
    req.userId = user._id.toString();
    req.userRole = user.globalRole;

    next();
  } catch (err) {
    next(err);
  }
}

export async function optionalAuthenticate(req, res, next) {
  try {
    let token = null;

    if (req.cookies && req.cookies.que_access_token) {
      token = req.cookies.que_access_token;
    } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (token) {
      const decoded = verifyAccessToken(token);
      if (decoded && decoded.userId) {
        const user = await User.findById(decoded.userId);
        if (user && user.isActive) {
          req.user = user;
          req.userId = user._id.toString();
          req.userRole = user.globalRole;
        }
      }
    }
  } catch {
    // Silently continue without user
  }
  next();
}

export function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AuthenticationError());
    }
    if (!roles.includes(req.user.globalRole)) {
      return next(new ForbiddenError('You do not have access to this resource'));
    }
    next();
  };
}
