import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import Business from '../../src/models/Business.js';
import User from '../../src/models/User.js';
import Queue from '../../src/models/Queue.js';
import QueueEntry from '../../src/models/QueueEntry.js';
import Appointment from '../../src/models/Appointment.js';
import Review from '../../src/models/Review.js';
import AuditLog from '../../src/models/AuditLog.js';
import { signAccessToken } from '../../src/utils/security.js';

describe('Admin Control Center (Milestone 9 / ADM)', () => {
  const adminId = '507f1f77bcf86cd799439099';
  const adminToken = signAccessToken({ userId: adminId, role: 'admin' });

  const customerId = '507f1f77bcf86cd799439055';
  const customerToken = signAccessToken({ userId: customerId, role: 'customer' });

  const mockBusinessId = '507f1f77bcf86cd7994390aa';
  let mockBusiness = {
    _id: mockBusinessId,
    name: 'Metropolis Dental',
    slug: 'metropolis-dental',
    status: 'pending',
    ownerId: { _id: '507f1f77bcf86cd799439001', name: 'Dr. John', email: 'john@example.com' },
    save: async function () {
      return this;
    },
  };

  const createMockQuery = (arr) => ({
    select: () => createMockQuery(arr),
    populate: () => createMockQuery(arr),
    sort: () => createMockQuery(arr),
    skip: () => createMockQuery(arr),
    limit: () => createMockQuery(arr),
    lean: async () => arr,
    then: (resolve, reject) => Promise.resolve(arr).then(resolve, reject),
  });

  beforeAll(() => {
    vi.spyOn(User, 'findById').mockImplementation(async (id) => {
      if (id.toString() === adminId) {
        return {
          _id: adminId,
          name: 'Platform Admin',
          email: 'admin@que.local',
          globalRole: 'admin',
          isActive: true,
        };
      }
      if (id.toString() === customerId) {
        return {
          _id: customerId,
          name: 'Regular Customer',
          email: 'customer@example.com',
          globalRole: 'customer',
          isActive: true,
        };
      }
      return null;
    });

    vi.spyOn(AuditLog, 'create').mockResolvedValue(true);
  });

  beforeEach(() => {
    mockBusiness = {
      _id: mockBusinessId,
      name: 'Metropolis Dental',
      slug: 'metropolis-dental',
      status: 'pending',
      ownerId: { _id: '507f1f77bcf86cd799439001', name: 'Dr. John', email: 'john@example.com' },
      save: async function () {
        return this;
      },
    };

    vi.spyOn(Business, 'findById').mockResolvedValue(mockBusiness);
    vi.spyOn(Business, 'countDocuments').mockResolvedValue(10);
    vi.spyOn(User, 'countDocuments').mockResolvedValue(100);
    vi.spyOn(Queue, 'countDocuments').mockResolvedValue(15);
    vi.spyOn(QueueEntry, 'countDocuments').mockResolvedValue(45);
    vi.spyOn(Appointment, 'countDocuments').mockResolvedValue(30);
    vi.spyOn(Review, 'countDocuments').mockResolvedValue(2);
  });

  it('ADM-1: GET /api/v1/admin/summary returns platform-wide operational totals and system health', async () => {
    const res = await request(app)
      .get('/api/v1/admin/summary')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.tenants).toBeDefined();
    expect(res.body.data.users).toBeDefined();
    expect(res.body.data.operations).toBeDefined();
    expect(res.body.data.system).toBeDefined();
    expect(res.body.data.system.memoryUsageMb).toBeGreaterThan(0);
  });

  it('ADM-2: rejects non-admin users with 403 Forbidden', async () => {
    const res = await request(app)
      .get('/api/v1/admin/summary')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('ADM-3: rejects unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/v1/admin/summary');
    expect(res.status).toBe(401);
  });

  it('ADM-4: lists businesses and updates business status with audit log', async () => {
    vi.spyOn(Business, 'find').mockImplementation(() => createMockQuery([mockBusiness]));

    // List businesses
    const listRes = await request(app)
      .get('/api/v1/admin/businesses?status=pending')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.businesses).toHaveLength(1);

    // Update status to active (Approve)
    const patchRes = await request(app)
      .patch(`/api/v1/admin/businesses/${mockBusinessId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'active', reason: 'Documents verified and clinic approved' });

    expect(patchRes.status).toBe(200);
    expect(mockBusiness.status).toBe('active');
  });

  it('ADM-5: lists platform users and updates user active status', async () => {
    const targetUser = {
      _id: '507f1f77bcf86cd799439077',
      name: 'Spammy User',
      email: 'spam@example.com',
      isActive: true,
      globalRole: 'customer',
      save: async function () {
        return this;
      },
    };

    vi.spyOn(User, 'find').mockImplementation(() => createMockQuery([targetUser]));
    vi.spyOn(User, 'findById').mockImplementation(async (id) => {
      if (id.toString() === adminId) {
        return { _id: adminId, globalRole: 'admin', isActive: true };
      }
      if (id.toString() === targetUser._id) {
        return targetUser;
      }
      return null;
    });

    const listRes = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.users).toHaveLength(1);

    // Deactivate user
    const patchRes = await request(app)
      .patch(`/api/v1/admin/users/${targetUser._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });

    expect(patchRes.status).toBe(200);
    expect(targetUser.isActive).toBe(false);
  });

  it('ADM-6: moderates flagged reviews and recomputes business rating', async () => {
    const mockReview = {
      _id: '507f1f77bcf86cd7994390r1',
      businessId: mockBusinessId,
      rating: 1,
      comment: 'Vulgar spam comment',
      moderationStatus: 'flagged',
      save: async function () {
        return this;
      },
    };

    vi.spyOn(Review, 'find').mockImplementation(() => createMockQuery([mockReview]));
    vi.spyOn(Review, 'findById').mockResolvedValue(mockReview);
    vi.spyOn(Business, 'findByIdAndUpdate').mockResolvedValue(mockBusiness);

    const listRes = await request(app)
      .get('/api/v1/admin/reviews/flagged')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.reviews).toHaveLength(1);

    // Hide review
    const modRes = await request(app)
      .patch(`/api/v1/admin/reviews/${mockReview._id}/moderate`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'hidden' });

    expect(modRes.status).toBe(200);
    expect(mockReview.moderationStatus).toBe('hidden');
  });

  it('ADM-7: inspects platform audit logs', async () => {
    const mockAuditLog = {
      _id: '507f1f77bcf86cd7994390l1',
      action: 'admin.business.status_change',
      actorUserId: { name: 'Platform Admin', email: 'admin@que.local' },
      entityType: 'business',
      entityId: mockBusinessId,
      metadata: { newStatus: 'active' },
      createdAt: new Date(),
    };

    vi.spyOn(AuditLog, 'find').mockImplementation(() => createMockQuery([mockAuditLog]));
    vi.spyOn(AuditLog, 'countDocuments').mockResolvedValue(1);

    const res = await request(app)
      .get('/api/v1/admin/audit')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.logs).toHaveLength(1);
    expect(res.body.data.logs[0].action).toBe('admin.business.status_change');
  });
});
