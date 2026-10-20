import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import Notification from '../../src/models/Notification.js';
import User from '../../src/models/User.js';
import { notificationsService } from '../../src/modules/notifications/notifications.service.js';
import { signAccessToken } from '../../src/utils/security.js';
import * as socketModule from '../../src/realtime/socket.js';
import * as emailService from '../../src/services/email.service.js';

describe('Real-Time & In-App Notifications (Milestone 5)', () => {
  const customerId = '507f1f77bcf86cd799439055';
  const customerToken = signAccessToken({ userId: customerId, role: 'customer' });

  const mockNotificationId = '507f1f77bcf86cd799439066';
  let mockNotificationsStore = [];

  beforeAll(() => {
    vi.spyOn(User, 'findById').mockImplementation(async (id) => {
      if (id.toString() === customerId) {
        return {
          _id: customerId,
          name: 'Jane Customer',
          email: 'jane@example.com',
          globalRole: 'customer',
          isActive: true,
          isEmailVerified: true,
          notificationPreferences: { email: true, push: true, inApp: true },
        };
      }
      return null;
    });

    vi.spyOn(socketModule, 'broadcastToRoom').mockImplementation(() => {});
  });

  beforeEach(() => {
    mockNotificationsStore = [
      {
        _id: mockNotificationId,
        userId: customerId,
        title: 'Ticket Called',
        message: 'Ticket #A001: Please proceed to Counter 1',
        type: 'ticket_called',
        isRead: false,
        createdAt: new Date(),
        toJSON: function () {
          return { id: this._id, ...this };
        },
        save: async function () {
          return this;
        },
      },
    ];

    vi.spyOn(Notification, 'find').mockImplementation(() => ({
      populate: () => ({
        sort: () => ({
          skip: () => ({
            limit: async () => mockNotificationsStore,
          }),
        }),
      }),
    }));

    vi.spyOn(Notification, 'countDocuments').mockImplementation(async (filter) => {
      if (filter.isRead === false) {
        return mockNotificationsStore.filter((n) => !n.isRead).length;
      }
      return mockNotificationsStore.length;
    });

    vi.spyOn(Notification, 'findOne').mockImplementation(async ({ _id, userId }) => {
      return (
        mockNotificationsStore.find(
          (n) => n._id.toString() === _id.toString() && n.userId.toString() === userId.toString()
        ) || null
      );
    });

    vi.spyOn(Notification, 'updateMany').mockImplementation(async () => {
      mockNotificationsStore.forEach((n) => {
        n.isRead = true;
      });
      return { modifiedCount: mockNotificationsStore.length };
    });

    vi.spyOn(Notification, 'create').mockImplementation(async (doc) => {
      const created = {
        _id: '507f1f77bcf86cd799439077',
        ...doc,
        createdAt: new Date(),
        toJSON: function () {
          return { id: this._id, ...this };
        },
      };
      mockNotificationsStore.push(created);
      return created;
    });
  });

  it('rejects unauthenticated requests to notification routes with 401', async () => {
    const res = await request(app).get('/api/v1/notifications');
    expect(res.status).toBe(401);
  });

  it('GET /api/v1/notifications returns user notification feed and unread count', async () => {
    const res = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.notifications).toHaveLength(1);
    expect(res.body.data.unreadCount).toBe(1);
    expect(res.body.data.notifications[0].title).toBe('Ticket Called');
  });

  it('GET /api/v1/notifications/unread-count returns accurate unread count', async () => {
    const res = await request(app)
      .get('/api/v1/notifications/unread-count')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.unreadCount).toBe(1);
  });

  it('PATCH /api/v1/notifications/:id/read marks notification as read', async () => {
    const res = await request(app)
      .patch(`/api/v1/notifications/${mockNotificationId}/read`)
      .set('Authorization', `Bearer ${customerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.notification.isRead).toBe(true);
    expect(res.body.data.unreadCount).toBe(0);
  });

  it('PATCH /api/v1/notifications/read-all marks all notifications as read', async () => {
    const res = await request(app)
      .patch('/api/v1/notifications/read-all')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.unreadCount).toBe(0);
  });

  it('notificationsService.sendNotification creates in-app notification and broadcasts socket event', async () => {
    const broadcastSpy = vi.spyOn(socketModule, 'broadcastToRoom');
    const sendEmailSpy = vi.spyOn(emailService, 'sendEmail').mockResolvedValue(true);

    const notification = await notificationsService.sendNotification({
      userId: customerId,
      title: 'Ticket Called Now',
      message: 'Please proceed to Counter 2',
      type: 'ticket_called',
      sendEmailAlert: true,
      metadata: { counterName: 'Counter 2' },
    });

    expect(notification).toBeDefined();
    expect(broadcastSpy).toHaveBeenCalledWith(
      `user:${customerId}`,
      'notification:new',
      expect.objectContaining({
        notification: expect.objectContaining({ title: 'Ticket Called Now' }),
      })
    );
    expect(sendEmailSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'jane@example.com',
        subject: 'Ticket Called Now',
      })
    );
  });
});
