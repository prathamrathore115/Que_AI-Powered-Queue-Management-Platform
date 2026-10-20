import Notification from '../../models/Notification.js';
import User from '../../models/User.js';
import { broadcastToRoom } from '../../realtime/socket.js';
import { sendEmail } from '../../services/email.service.js';
import { NotFoundError } from '../../utils/errors.js';

export const notificationsService = {
  /**
   * Send in-app notification and optionally an email alert
   */
  async sendNotification({
    userId,
    businessId = null,
    ticketId = null,
    title,
    message,
    type = 'general',
    metadata = {},
    sendEmailAlert = false,
  }) {
    if (!userId) return null;

    // 1. Create in-app notification
    const notification = await Notification.create({
      userId,
      businessId,
      ticketId,
      title,
      message,
      type,
      metadata,
      isRead: false,
    });

    // 2. Broadcast real-time event to user room
    broadcastToRoom(`user:${userId}`, 'notification:new', {
      notification: notification.toJSON(),
    });

    // 3. Dispatch email if requested or configured in user preferences
    try {
      const user = await User.findById(userId);
      if (user && (sendEmailAlert || user.notificationPreferences?.email)) {
        await sendEmail({
          to: user.email,
          subject: title,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <h2 style="color: #4f46e5;">${title}</h2>
              <p style="font-size: 16px; color: #374151;">${message}</p>
              ${
                metadata?.counterName
                  ? `<div style="background-color: #f3f4f6; padding: 12px; border-radius: 8px; margin: 16px 0;">
                      <strong>Assigned Counter:</strong> ${metadata.counterName}
                    </div>`
                  : ''
              }
              <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
              <p style="font-size: 12px; color: #9ca3af;">Que Platform &bull; Automated Queue Alerts</p>
            </div>
          `,
          type,
        });
      }
    } catch (err) {
      // Don't fail the operation if email fails
      console.error('Failed to send notification email', err);
    }

    return notification;
  },

  /**
   * List paginated notifications for user
   */
  async listNotifications(userId, { unreadOnly = false, page = 1, limit = 20 } = {}) {
    const query = { userId };
    if (unreadOnly) {
      query.isRead = false;
    }

    const skip = (page - 1) * limit;

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(query)
        .populate('businessId', 'name slug')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Notification.countDocuments(query),
      Notification.countDocuments({ userId, isRead: false }),
    ]);

    return {
      notifications,
      unreadCount,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  },

  /**
   * Mark a single notification as read
   */
  async markAsRead(notificationId, userId) {
    const notification = await Notification.findOne({ _id: notificationId, userId });
    if (!notification) {
      throw new NotFoundError('Notification not found');
    }

    notification.isRead = true;
    await notification.save();

    const unreadCount = await Notification.countDocuments({ userId, isRead: false });

    // Notify user's socket of updated count
    broadcastToRoom(`user:${userId}`, 'notification:count', { unreadCount });

    return { notification, unreadCount };
  },

  /**
   * Mark all notifications as read for user
   */
  async markAllAsRead(userId) {
    await Notification.updateMany({ userId, isRead: false }, { $set: { isRead: true } });

    broadcastToRoom(`user:${userId}`, 'notification:count', { unreadCount: 0 });

    return { success: true, unreadCount: 0 };
  },

  /**
   * Get unread notification count
   */
  async getUnreadCount(userId) {
    const unreadCount = await Notification.countDocuments({ userId, isRead: false });
    return { unreadCount };
  },
};
