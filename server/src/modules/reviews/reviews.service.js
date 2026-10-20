import mongoose from 'mongoose';
import Review from '../../models/Review.js';
import Business from '../../models/Business.js';
import QueueEntry from '../../models/QueueEntry.js';
import Appointment from '../../models/Appointment.js';
import { NotFoundError, BadRequestError, ConflictError, ForbiddenError } from '../../utils/errors.js';

export const reviewsService = {
  /**
   * Helper to recompute and persist ratingAverage and ratingCount on Business
   */
  async recomputeBusinessRating(businessId) {
    const publishedReviews = await Review.find({
      businessId,
      moderationStatus: 'published',
    }).select('rating');

    const ratingCount = publishedReviews.length;
    const ratingAverage = ratingCount > 0
      ? Math.round((publishedReviews.reduce((sum, r) => sum + r.rating, 0) / ratingCount) * 10) / 10
      : 0;

    await Business.findByIdAndUpdate(businessId, {
      ratingAverage,
      ratingCount,
    });

    return { ratingAverage, ratingCount };
  },

  /**
   * List reviews for a business
   * Public viewers see only 'published' reviews.
   * Business members see all and can filter by moderationStatus.
   */
  async listReviews({ businessId, page = 1, limit = 10, moderationStatus, isMember = false }) {
    const business = await Business.findById(businessId);
    if (!business) {
      throw new NotFoundError('Business not found');
    }

    const filter = { businessId: new mongoose.Types.ObjectId(businessId) };

    if (!isMember) {
      filter.moderationStatus = 'published';
    } else if (moderationStatus) {
      filter.moderationStatus = moderationStatus;
    }

    const skip = (Math.max(1, page) - 1) * Math.max(1, limit);

    const [reviews, totalCount, allRatings] = await Promise.all([
      Review.find(filter)
        .populate('userId', 'name')
        .populate('businessReply.repliedBy', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Review.countDocuments(filter),
      Review.find({ businessId, moderationStatus: 'published' }).select('rating').lean(),
    ]);

    // Compute star breakdown for published reviews
    const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of allRatings) {
      if (breakdown[r.rating] !== undefined) {
        breakdown[r.rating]++;
      }
    }

    return {
      reviews,
      totalCount,
      page: Number(page),
      totalPages: Math.ceil(totalCount / limit) || 1,
      ratingSummary: {
        ratingAverage: business.ratingAverage || 0,
        ratingCount: business.ratingCount || 0,
        breakdown,
      },
    };
  },

  /**
   * Create a review after a completed visit (Queue Entry or Appointment)
   */
  async createReview({ businessId, userId, rating, comment, queueEntryId, appointmentId }) {
    const business = await Business.findById(businessId);
    if (!business) {
      throw new NotFoundError('Business not found');
    }

    if (!rating || rating < 1 || rating > 5) {
      throw new BadRequestError('Rating must be an integer between 1 and 5');
    }

    if (!queueEntryId && !appointmentId) {
      throw new BadRequestError('A completed queue visit or appointment is required to review');
    }

    let verifiedVisit = false;

    // 1. Verify Queue Visit
    if (queueEntryId) {
      const entry = await QueueEntry.findOne({
        _id: queueEntryId,
        businessId,
        userId,
      });

      if (!entry) {
        throw new ForbiddenError('Queue entry not found or does not belong to you');
      }

      if (entry.status !== 'completed') {
        throw new BadRequestError('You can only review after your visit is completed');
      }

      // Check for existing review
      const existing = await Review.findOne({ queueEntryId });
      if (existing) {
        throw new ConflictError('A review has already been submitted for this queue visit');
      }

      verifiedVisit = true;
    }

    // 2. Verify Appointment Visit
    if (appointmentId) {
      const apt = await Appointment.findOne({
        _id: appointmentId,
        businessId,
        userId,
      });

      if (!apt) {
        throw new ForbiddenError('Appointment not found or does not belong to you');
      }

      if (apt.status !== 'completed') {
        throw new BadRequestError('You can only review after your appointment is completed');
      }

      // Check for existing review
      const existing = await Review.findOne({ appointmentId });
      if (existing) {
        throw new ConflictError('A review has already been submitted for this appointment');
      }

      verifiedVisit = true;
    }

    const review = await Review.create({
      businessId,
      userId,
      rating: Math.round(rating),
      comment: (comment || '').trim(),
      queueEntryId: queueEntryId || null,
      appointmentId: appointmentId || null,
      moderationStatus: 'published',
      isVerifiedVisit: verifiedVisit,
    });

    // Recompute business ratings
    await this.recomputeBusinessRating(businessId);

    return review;
  },

  /**
   * Business owner/staff public reply to a review
   */
  async replyToReview({ reviewId, businessId, staffUserId, text }) {
    const review = await Review.findOne({ _id: reviewId, businessId });
    if (!review) {
      throw new NotFoundError('Review not found for this business');
    }

    if (!text || !text.trim()) {
      throw new BadRequestError('Reply text cannot be empty');
    }

    review.businessReply = {
      text: text.trim(),
      repliedAt: new Date(),
      repliedBy: staffUserId,
    };

    await review.save();
    return review;
  },

  /**
   * Moderate review (flag / hide / publish)
   */
  async moderateReview({ reviewId, businessId, status }) {
    if (!['published', 'hidden', 'flagged'].includes(status)) {
      throw new BadRequestError("Status must be 'published', 'hidden', or 'flagged'");
    }

    const review = await Review.findOne({ _id: reviewId, businessId });
    if (!review) {
      throw new NotFoundError('Review not found');
    }

    review.moderationStatus = status;
    await review.save();

    // Recompute business ratings whenever published status changes
    await this.recomputeBusinessRating(businessId);

    return review;
  },
};
