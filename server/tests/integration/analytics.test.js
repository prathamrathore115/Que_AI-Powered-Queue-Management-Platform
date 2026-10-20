import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import Business from '../../src/models/Business.js';
import BusinessMembership from '../../src/models/BusinessMembership.js';
import QueueEntry from '../../src/models/QueueEntry.js';
import Appointment from '../../src/models/Appointment.js';
import PredictionLog from '../../src/models/PredictionLog.js';
import User from '../../src/models/User.js';
import { signAccessToken } from '../../src/utils/security.js';

describe('Analytics Engine (Milestone 8)', () => {
  const ownerId = '507f1f77bcf86cd799439001';
  const ownerToken = signAccessToken({ userId: ownerId, role: 'business_owner' });

  const unauthorizedUserId = '507f1f77bcf86cd799439002';
  const unauthorizedToken = signAccessToken({ userId: unauthorizedUserId, role: 'customer' });

  const businessId = '507f1f77bcf86cd7994390aa';
  const mockBusiness = {
    _id: businessId,
    name: 'Gotham City Clinic',
    slug: 'gotham-clinic',
    timezone: 'America/New_York',
    ratingAverage: 4.8,
    ratingCount: 25,
  };

  const createMockQuery = (arr) => ({
    select: () => createMockQuery(arr),
    populate: () => createMockQuery(arr),
    sort: () => createMockQuery(arr),
    limit: () => createMockQuery(arr),
    lean: async () => arr,
    then: (resolve, reject) => Promise.resolve(arr).then(resolve, reject),
  });

  beforeAll(() => {
    vi.spyOn(User, 'findById').mockImplementation(async (id) => {
      if (id.toString() === ownerId) {
        return { _id: ownerId, name: 'Owner Wayne', globalRole: 'business_owner', isActive: true };
      }
      if (id.toString() === unauthorizedUserId) {
        return { _id: unauthorizedUserId, name: 'Customer Joker', globalRole: 'customer', isActive: true };
      }
      return null;
    });

    vi.spyOn(Business, 'findById').mockImplementation(async (id) => {
      if (id.toString() === businessId) return mockBusiness;
      return null;
    });

    vi.spyOn(BusinessMembership, 'findOne').mockImplementation(async ({ businessId: bId, userId: uId, status }) => {
      if (bId.toString() === businessId && uId.toString() === ownerId && status === 'active') {
        return {
          businessId,
          userId: ownerId,
          role: 'owner',
          permissions: ['*'],
          status: 'active',
        };
      }
      return null;
    });
  });

  it('ANA-1: calculates accurate summary metrics, wait times, and rates from persisted records', async () => {
    const baseTime = new Date('2026-10-20T10:00:00Z');

    const mockEntries = [
      // Entry 1: Completed, 10 min wait, 15 min service
      {
        status: 'completed',
        joinedAt: new Date(baseTime.getTime()),
        calledAt: new Date(baseTime.getTime() + 10 * 60000),
        servedAt: new Date(baseTime.getTime() + 10 * 60000),
        completedAt: new Date(baseTime.getTime() + 25 * 60000),
      },
      // Entry 2: Completed, 20 min wait, 25 min service
      {
        status: 'completed',
        joinedAt: new Date(baseTime.getTime() + 5 * 60000),
        calledAt: new Date(baseTime.getTime() + 25 * 60000),
        servedAt: new Date(baseTime.getTime() + 25 * 60000),
        completedAt: new Date(baseTime.getTime() + 50 * 60000),
      },
      // Entry 3: Abandoned (cancelled while waiting)
      {
        status: 'cancelled',
        calledAt: null,
        joinedAt: new Date(baseTime.getTime() + 10 * 60000),
        cancelledAt: new Date(baseTime.getTime() + 15 * 60000),
      },
      // Entry 4: No-show (called then marked no-show)
      {
        status: 'no_show',
        calledAt: new Date(baseTime.getTime() + 30 * 60000),
        joinedAt: new Date(baseTime.getTime() + 15 * 60000),
      },
    ];

    const mockAppointments = [
      { status: 'completed', scheduledStartTime: baseTime },
      { status: 'cancelled', scheduledStartTime: baseTime },
    ];

    vi.spyOn(QueueEntry, 'find').mockImplementation(() => createMockQuery(mockEntries));
    vi.spyOn(Appointment, 'find').mockImplementation(() => createMockQuery(mockAppointments));

    const res = await request(app)
      .get(`/api/v1/businesses/${businessId}/analytics/summary?startDate=2026-10-01&endDate=2026-10-21`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const data = res.body.data;
    expect(data.queues.totalEntries).toBe(4);
    expect(data.queues.servedEntries).toBe(2);
    expect(data.queues.calledEntries).toBe(3); // 2 completed + 1 no-show
    expect(data.queues.abandonedEntries).toBe(1);

    // Wait times: [10, 20, 15 (no-show)] -> sorted: [10, 15, 20] -> median 15 min
    expect(data.queues.waitTimes.medianMinutes).toBe(15);
    expect(data.queues.waitTimes.averageMinutes).toBe(15);

    // Rates
    expect(data.queues.abandonmentRatePercent).toBe(25); // 1/4 = 25%
    expect(data.queues.noShowRatePercent).toBe(33.3); // 1/3 = 33.3%

    // Appointments
    expect(data.appointments.totalAppointments).toBe(2);
    expect(data.appointments.completionRatePercent).toBe(50);
  });

  it('ANA-3: triggers small-sample caution safeguards when sample size < 20', async () => {
    // Only 4 records total
    vi.spyOn(QueueEntry, 'find').mockImplementation(() => createMockQuery([{ status: 'completed', joinedAt: new Date() }]));
    vi.spyOn(Appointment, 'find').mockImplementation(() => createMockQuery([]));

    const res = await request(app)
      .get(`/api/v1/businesses/${businessId}/analytics/summary`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.safeguards.hasSmallSampleWarning).toBe(true);
    expect(res.body.data.safeguards.warningMessage).toContain('Fewer than 20 observations');
  });

  it('ANA-2: provides 7x24 demand heatmap', async () => {
    const mondayNoon = new Date('2026-10-19T12:00:00Z'); // Monday 12:00 UTC
    vi.spyOn(QueueEntry, 'find').mockImplementation(() => createMockQuery([{ joinedAt: mondayNoon }]));
    vi.spyOn(Appointment, 'find').mockImplementation(() => createMockQuery([{ scheduledStartTime: mondayNoon }]));

    const res = await request(app)
      .get(`/api/v1/businesses/${businessId}/analytics/demand`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(168); // 7 * 24 hours
    const match = res.body.data.find((cell) => cell.dayIndex === mondayNoon.getDay() && cell.hour === mondayNoon.getHours());
    expect(match.count).toBe(2);
  });

  it('ANA-1 & PRED: provides prediction accuracy metrics (MAE and Bias)', async () => {
    const mockLogs = [
      { predictedWaitMinutes: 20, actualWaitMinutes: 15, source: 'model' }, // Error: 5, diff: +5
      { predictedWaitMinutes: 10, actualWaitMinutes: 12, source: 'baseline' }, // Error: 2, diff: -2
    ];

    vi.spyOn(PredictionLog, 'find').mockImplementation(() => createMockQuery(mockLogs));

    const res = await request(app)
      .get(`/api/v1/businesses/${businessId}/analytics/predictions`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.totalEvaluated).toBe(2);
    expect(res.body.data.overallMae).toBe(3.5); // (5 + 2) / 2
    expect(res.body.data.overallBias).toBe(1.5); // (5 - 2) / 2
    expect(res.body.data.bySource.model.count).toBe(1);
    expect(res.body.data.bySource.baseline.count).toBe(1);
  });

  it('ANA-4: streams RFC 4180 CSV export with proper headers', async () => {
    const mockEntries = [
      {
        ticketNumber: 'A001',
        queueId: { name: 'Main Clinic Queue' },
        serviceId: { name: 'Doctor Consultation' },
        status: 'completed',
        source: 'remote_app',
        joinedAt: new Date('2026-10-20T10:00:00Z'),
        calledAt: new Date('2026-10-20T10:15:00Z'),
        completedAt: new Date('2026-10-20T10:35:00Z'),
        estimatedWaitMinutes: 15,
        predictionSource: 'model',
      },
    ];

    vi.spyOn(QueueEntry, 'find').mockImplementation(() => createMockQuery(mockEntries));

    const res = await request(app)
      .get(`/api/v1/businesses/${businessId}/analytics/export.csv`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.text).toContain('Ticket Number,Queue,Service,Status,Source');
    expect(res.text).toContain('"A001"');
    expect(res.text).toContain('"Doctor Consultation"');
    expect(res.text).toContain('"model"');
  });

  it('BIZ-5 / Tenant Isolation: unauthorized user is FORBIDDEN from viewing analytics', async () => {
    const res = await request(app)
      .get(`/api/v1/businesses/${businessId}/analytics/summary`)
      .set('Authorization', `Bearer ${unauthorizedToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });
});
