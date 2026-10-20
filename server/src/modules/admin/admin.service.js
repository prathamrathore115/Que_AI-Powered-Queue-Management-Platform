import mongoose from 'mongoose';
import Business from '../../models/Business.js';
import User from '../../models/User.js';
import Queue from '../../models/Queue.js';
import QueueEntry from '../../models/QueueEntry.js';
import Appointment from '../../models/Appointment.js';
import Review from '../../models/Review.js';
import AuditLog from '../../models/AuditLog.js';
import { NotFoundError, BadRequestError } from '../../utils/errors.js';
import { getConnectionStatus } from '../../config/database.js';
import { reviewsService } from '../reviews/reviews.service.js';

export const adminService = {
  /**
   * Platform-wide high-level metrics summary (PRD Section 11.11)
   */
  async getPlatformSummary() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalBusinesses,
      activeBusinesses,
      pendingBusinesses,
      suspendedBusinesses,
      totalUsers,
      customerCount,
      ownerCount,
      totalQueues,
      entriesToday,
      totalCompletedAppointments,
      flaggedReviewsCount,
      dbStatus,
    ] = await Promise.all([
      Business.countDocuments(),
      Business.countDocuments({ status: 'active' }),
      Business.countDocuments({ status: 'pending' }),
      Business.countDocuments({ status: 'suspended' }),
      User.countDocuments(),
      User.countDocuments({ globalRole: 'customer' }),
      User.countDocuments({ globalRole: 'business_owner' }),
      Queue.countDocuments(),
      QueueEntry.countDocuments({ joinedAt: { $gte: today } }),
      Appointment.countDocuments({ status: 'completed' }),
      Review.countDocuments({ moderationStatus: 'flagged' }),
      getConnectionStatus(),
    ]);

    return {
      tenants: {
        total: totalBusinesses,
        active: activeBusinesses,
        pending: pendingBusinesses,
        suspended: suspendedBusinesses,
      },
      users: {
        total: totalUsers,
        customers: customerCount,
        businessOwners: ownerCount,
      },
      operations: {
        totalQueues,
        entriesToday,
        totalCompletedAppointments,
      },
      moderation: {
        flaggedReviewsCount,
      },
      system: {
        databaseConnected: dbStatus.isConnected,
        memoryUsageMb: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        uptimeSeconds: Math.round(process.uptime()),
        nodeVersion: process.version,
      },
    };
  },

  /**
   * List all businesses with pagination and search
   */
  async listBusinesses({ status, search, page = 1, limit = 20 }) {
    const filter = {};
    if (status && status !== 'all') {
      filter.status = status;
    }
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { slug: { $regex: search, $options: 'i' } },
        { contactEmail: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Math.max(1, page) - 1) * Math.max(1, limit);

    const [businesses, total] = await Promise.all([
      Business.find(filter)
        .populate('ownerId', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Business.countDocuments(filter),
    ]);

    return {
      businesses,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / limit) || 1,
    };
  },

  /**
   * Update business status (approve, suspend, reactivate, close)
   */
  async updateBusinessStatus(businessId, { status, reason, adminUserId }) {
    if (!['pending', 'active', 'suspended', 'closed'].includes(status)) {
      throw new BadRequestError('Invalid business status');
    }

    const business = await Business.findById(businessId);
    if (!business) {
      throw new NotFoundError('Business not found');
    }

    const oldStatus = business.status;
    business.status = status;
    await business.save();

    // Log admin audit action
    await AuditLog.create({
      businessId: business._id,
      actorUserId: adminUserId,
      action: 'admin.business.status_change',
      entityType: 'business',
      entityId: business._id.toString(),
      metadata: {
        oldStatus,
        newStatus: status,
        reason: reason || 'Administrative action',
      },
    });

    return business;
  },

  /**
   * List all platform users with filtering
   */
  async listUsers({ role, search, page = 1, limit = 20 }) {
    const filter = {};
    if (role && role !== 'all') {
      filter.globalRole = role;
    }
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Math.max(1, page) - 1) * Math.max(1, limit);

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-passwordHash')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      User.countDocuments(filter),
    ]);

    return {
      users,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / limit) || 1,
    };
  },

  /**
   * Update user status (deactivate, reactivate, change global role)
   */
  async updateUserStatus(userId, { isActive, globalRole, adminUserId }) {
    const user = await User.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    if (isActive !== undefined) user.isActive = Boolean(isActive);
    if (globalRole && ['customer', 'business_owner', 'admin'].includes(globalRole)) {
      user.globalRole = globalRole;
    }

    await user.save();

    await AuditLog.create({
      actorUserId: adminUserId,
      action: 'admin.user.update',
      entityType: 'user',
      entityId: user._id.toString(),
      metadata: {
        isActive: user.isActive,
        globalRole: user.globalRole,
      },
    });

    return user;
  },

  /**
   * List flagged or hidden reviews for moderation
   */
  async listFlaggedReviews({ page = 1, limit = 20 }) {
    const skip = (Math.max(1, page) - 1) * Math.max(1, limit);

    const filter = { moderationStatus: { $in: ['flagged', 'hidden'] } };

    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .populate('businessId', 'name slug')
        .populate('userId', 'name email')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Review.countDocuments(filter),
    ]);

    return {
      reviews,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / limit) || 1,
    };
  },

  /**
   * Moderate review
   */
  async moderateReview(reviewId, { status, adminUserId }) {
    if (!['published', 'hidden', 'flagged'].includes(status)) {
      throw new BadRequestError('Invalid moderation status');
    }

    const review = await Review.findById(reviewId);
    if (!review) {
      throw new NotFoundError('Review not found');
    }

    review.moderationStatus = status;
    await review.save();

    // Recompute business ratings
    await reviewsService.recomputeBusinessRating(review.businessId);

    await AuditLog.create({
      businessId: review.businessId,
      actorUserId: adminUserId,
      action: 'admin.review.moderate',
      entityType: 'review',
      entityId: review._id.toString(),
      metadata: { status },
    });

    return review;
  },

  /**
   * List platform audit logs
   */
  async listAuditLogs({ page = 1, limit = 50, action }) {
    const filter = {};
    if (action) filter.action = action;

    const skip = (Math.max(1, page) - 1) * Math.max(1, limit);

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .populate('actorUserId', 'name email globalRole')
        .populate('businessId', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      AuditLog.countDocuments(filter),
    ]);

    return {
      logs,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / limit) || 1,
    };
  },
};
