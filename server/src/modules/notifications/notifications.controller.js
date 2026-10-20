import { notificationsService } from './notifications.service.js';

export const notificationsController = {
  async list(req, res, next) {
    try {
      const data = await notificationsService.listNotifications(req.userId, {
        unreadOnly: req.query.unread === 'true',
        page: parseInt(req.query.page, 10) || 1,
        limit: parseInt(req.query.limit, 10) || 20,
      });
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async markRead(req, res, next) {
    try {
      const data = await notificationsService.markAsRead(req.params.id, req.userId);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async markAllRead(req, res, next) {
    try {
      const data = await notificationsService.markAllAsRead(req.userId);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async getUnreadCount(req, res, next) {
    try {
      const data = await notificationsService.getUnreadCount(req.userId);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
};
