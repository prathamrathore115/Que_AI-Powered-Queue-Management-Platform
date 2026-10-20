import { adminService } from './admin.service.js';

export const adminController = {
  /**
   * GET /api/v1/admin/summary
   */
  async getSummary(req, res, next) {
    try {
      const summary = await adminService.getPlatformSummary();
      res.json({
        success: true,
        data: summary,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/v1/admin/businesses
   */
  async listBusinesses(req, res, next) {
    try {
      const { status, search, page, limit } = req.query;
      const data = await adminService.listBusinesses({ status, search, page, limit });
      res.json({
        success: true,
        data,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * PATCH /api/v1/admin/businesses/:id/status
   */
  async updateBusinessStatus(req, res, next) {
    try {
      const { id } = req.params;
      const { status, reason } = req.body;
      const business = await adminService.updateBusinessStatus(id, {
        status,
        reason,
        adminUserId: req.userId,
      });
      res.json({
        success: true,
        data: business,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/v1/admin/users
   */
  async listUsers(req, res, next) {
    try {
      const { role, search, page, limit } = req.query;
      const data = await adminService.listUsers({ role, search, page, limit });
      res.json({
        success: true,
        data,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * PATCH /api/v1/admin/users/:id/status
   */
  async updateUserStatus(req, res, next) {
    try {
      const { id } = req.params;
      const { isActive, globalRole } = req.body;
      const user = await adminService.updateUserStatus(id, {
        isActive,
        globalRole,
        adminUserId: req.userId,
      });
      res.json({
        success: true,
        data: user,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/v1/admin/reviews/flagged
   */
  async listFlaggedReviews(req, res, next) {
    try {
      const { page, limit } = req.query;
      const data = await adminService.listFlaggedReviews({ page, limit });
      res.json({
        success: true,
        data,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * PATCH /api/v1/admin/reviews/:id/moderate
   */
  async moderateReview(req, res, next) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const review = await adminService.moderateReview(id, {
        status,
        adminUserId: req.userId,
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
   * GET /api/v1/admin/audit
   */
  async listAuditLogs(req, res, next) {
    try {
      const { page, limit, action } = req.query;
      const data = await adminService.listAuditLogs({ page, limit, action });
      res.json({
        success: true,
        data,
      });
    } catch (err) {
      next(err);
    }
  },
};
