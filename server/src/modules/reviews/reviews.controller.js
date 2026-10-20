import { reviewsService } from './reviews.service.js';

export const reviewsController = {
  /**
   * GET /api/v1/businesses/:businessId/reviews
   */
  async listReviews(req, res, next) {
    try {
      const { businessId } = req.params;
      const { page, limit, moderationStatus } = req.query;
      const isMember = !!req.membership;

      const data = await reviewsService.listReviews({
        businessId,
        page,
        limit,
        moderationStatus,
        isMember,
      });

      res.json({
        success: true,
        data,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * POST /api/v1/businesses/:businessId/reviews
   */
  async createReview(req, res, next) {
    try {
      const { businessId } = req.params;
      const { rating, comment, queueEntryId, appointmentId } = req.body;

      const review = await reviewsService.createReview({
        businessId,
        userId: req.userId,
        rating,
        comment,
        queueEntryId,
        appointmentId,
      });

      res.status(201).json({
        success: true,
        data: review,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * PATCH /api/v1/businesses/:businessId/reviews/:reviewId/reply
   */
  async replyToReview(req, res, next) {
    try {
      const { businessId, reviewId } = req.params;
      const { text } = req.body;

      const review = await reviewsService.replyToReview({
        reviewId,
        businessId,
        staffUserId: req.userId,
        text,
      });

      res.json({
        success: true,
        data: review,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * PATCH /api/v1/businesses/:businessId/reviews/:reviewId/moderate
   */
  async moderateReview(req, res, next) {
    try {
      const { businessId, reviewId } = req.params;
      const { status } = req.body;

      const review = await reviewsService.moderateReview({
        reviewId,
        businessId,
        status,
      });

      res.json({
        success: true,
        data: review,
      });
    } catch (err) {
      next(err);
    }
  },
};
