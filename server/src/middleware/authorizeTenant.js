import Business from '../models/Business.js';
import BusinessMembership from '../models/BusinessMembership.js';
import { NotFoundError, ForbiddenError, ValidationError } from '../utils/errors.js';

/**
 * Middleware ensuring the authenticated user has an active membership in the business
 * and optionally possesses specific permission(s).
 * Enforces strict multi-tenant isolation per PRD Section 2.2 and 19.3.
 */
export function authorizeTenant(requiredPermission = null) {
  return async (req, res, next) => {
    try {
      let businessId = req.params.businessId || req.body?.businessId || req.query?.businessId;

      if (!businessId && req.params.queueId) {
        const Queue = (await import('../models/Queue.js')).default;
        const queue = await Queue.findById(req.params.queueId);
        if (queue) {
          businessId = queue.businessId.toString();
          req.queue = queue;
        }
      }

      if (!businessId && req.params.entryId) {
        const QueueEntry = (await import('../models/QueueEntry.js')).default;
        const entry = await QueueEntry.findById(req.params.entryId);
        if (entry) {
          businessId = entry.businessId.toString();
          req.queueEntry = entry;
        }
      }

      if (!businessId) {
        return next(new ValidationError('Business ID is required for this operation'));
      }

      // Check valid ObjectId format
      if (!/^[0-9a-fA-F]{24}$/.test(businessId)) {
        return next(new ValidationError('Invalid business ID format'));
      }

      const business = await Business.findById(businessId);
      if (!business) {
        return next(new NotFoundError('Business not found'));
      }

      // Platform admins have read-only oversight
      if (req.user?.globalRole === 'admin' && (!requiredPermission || requiredPermission === 'analytics.view')) {
        req.business = business;
        req.membership = { role: 'admin', permissions: ['*'] };
        return next();
      }

      // Find active membership for the authenticated user in this tenant
      const membership = await BusinessMembership.findOne({
        businessId: business._id,
        userId: req.userId,
        status: 'active',
      });

      if (!membership) {
        return next(new ForbiddenError('You do not belong to this business'));
      }

      // Business owners have all permissions
      if (membership.role === 'owner') {
        req.business = business;
        req.membership = membership;
        return next();
      }

      // Verify specific permission if required
      if (requiredPermission) {
        const hasPermission = membership.permissions.includes(requiredPermission);
        if (!hasPermission) {
          return next(
            new ForbiddenError(`Missing required permission: ${requiredPermission}`)
          );
        }
      }

      req.business = business;
      req.membership = membership;
      next();
    } catch (err) {
      next(err);
    }
  };
}
