import { describe, it, expect, vi, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import Business from '../../src/models/Business.js';
import BusinessMembership from '../../src/models/BusinessMembership.js';
import User from '../../src/models/User.js';
import Queue from '../../src/models/Queue.js';
import QueueEntry from '../../src/models/QueueEntry.js';
import AuditLog from '../../src/models/AuditLog.js';
import { signAccessToken } from '../../src/utils/security.js';

describe('Core Queue Engine (Milestone 4)', () => {
  const userA_Id = '507f1f77bcf86cd799439011';
  const userB_Id = '507f1f77bcf86cd799439022';

  const tokenUserA = signAccessToken({ userId: userA_Id, role: 'business_owner' });
  const tokenUserB = signAccessToken({ userId: userB_Id, role: 'customer' });

  const businessA_Id = '507f1f77bcf86cd7994390aa';
  const queue1_Id = '507f1f77bcf86cd7994390c1';
  const entry1_Id = '507f1f77bcf86cd7994390e1';
  const entry2_Id = '507f1f77bcf86cd7994390e2';

  const testTrackerToken = 'track-abc-123-xyz';

  beforeAll(() => {
    // Mock Users
    vi.spyOn(User, 'findById').mockImplementation(async (id) => {
      if (id?.toString() === userA_Id) {
        return {
          _id: userA_Id,
          name: 'Owner Alice',
          email: 'alice@business-a.com',
          globalRole: 'business_owner',
          isActive: true,
          isEmailVerified: true,
        };
      }
      if (id?.toString() === userB_Id) {
        return {
          _id: userB_Id,
          name: 'Customer Bob',
          email: 'bob@example.com',
          globalRole: 'customer',
          isActive: true,
          isEmailVerified: true,
        };
      }
      return null;
    });

    // Mock Business
    vi.spyOn(Business, 'findById').mockImplementation(async (id) => {
      if (id?.toString() === businessA_Id) {
        return {
          _id: businessA_Id,
          name: 'Alice Dental Clinic',
          slug: 'alice-dental-clinic',
          ownerId: userA_Id,
          status: 'active',
          toJSON: () => ({ id: businessA_Id, name: 'Alice Dental Clinic' }),
        };
      }
      return null;
    });

    // Mock BusinessMembership
    vi.spyOn(BusinessMembership, 'findOne').mockImplementation(async (query) => {
      if (query.businessId?.toString() === businessA_Id && query.userId?.toString() === userA_Id) {
        return {
          _id: '507f1f77bcf86cd799439099',
          businessId: businessA_Id,
          userId: userA_Id,
          role: 'owner',
          permissions: ['queues.manage', 'queues.operate'],
          status: 'active',
        };
      }
      return null;
    });

    // Mock AuditLog
    vi.spyOn(AuditLog, 'create').mockResolvedValue(true);

    // Mock default Queue lookups
    vi.spyOn(Queue, 'findById').mockImplementation(async (id) => {
      if (id?.toString() === queue1_Id) {
        return {
          _id: queue1_Id,
          businessId: businessA_Id,
          name: 'Express Check-In',
          prefix: 'E',
          status: 'open',
          capacity: 50,
          maxPartySize: 6,
          isVirtualAllowed: true,
          averageServiceMinutes: 10,
          isActive: true,
          counters: [{ name: 'Counter 1', isActive: true }],
        };
      }
      return null;
    });

    vi.spyOn(Queue, 'findOne').mockImplementation((query) => {
      if (query?._id?.toString() === queue1_Id) {
        return Promise.resolve({
          _id: queue1_Id,
          businessId: businessA_Id,
          name: 'Express Check-In',
          prefix: 'E',
          status: 'open',
          capacity: 50,
          maxPartySize: 6,
          isVirtualAllowed: true,
          averageServiceMinutes: 10,
          isActive: true,
          counters: [{ name: 'Counter 1', isActive: true }],
        });
      }
      return Promise.resolve(null);
    });

    const createMockQuery = (arr) => ({
      select: () => createMockQuery(arr),
      limit: () => createMockQuery(arr),
      lean: async () => arr,
      then: (resolve, reject) => Promise.resolve(arr).then(resolve, reject),
    });
    vi.spyOn(QueueEntry, 'find').mockImplementation(() => createMockQuery([]));
  });

  describe('Queue Lifecycle & Atomic Ticket Numbering', () => {
    it('creates a new queue for a business with prefix and counters', async () => {
      vi.spyOn(Queue, 'create').mockResolvedValueOnce({
        _id: queue1_Id,
        businessId: businessA_Id,
        name: 'Express Check-In',
        prefix: 'E',
        capacity: 50,
        averageServiceMinutes: 10,
        currentSequence: 0,
        status: 'open',
        counters: [{ name: 'Desk 1', isActive: true }],
        toJSON: () => ({
          id: queue1_Id,
          businessId: businessA_Id,
          name: 'Express Check-In',
          prefix: 'E',
          status: 'open',
        }),
      });

      const res = await request(app)
        .post(`/api/v1/businesses/${businessA_Id}/queues`)
        .set('Cookie', [`que_access_token=${tokenUserA}`])
        .send({
          name: 'Express Check-In',
          prefix: 'E',
          capacity: 50,
          averageServiceMinutes: 10,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Express Check-In');
      expect(res.body.data.prefix).toBe('E');
    });

    it('issues ticket with atomic numbering (E001, E002) and tracker token', async () => {
      vi.spyOn(Queue, 'findOne').mockResolvedValueOnce({
        _id: queue1_Id,
        businessId: businessA_Id,
        name: 'Express Check-In',
        prefix: 'E',
        status: 'open',
        capacity: 50,
        maxPartySize: 6,
        isVirtualAllowed: true,
        averageServiceMinutes: 10,
        lastResetDate: new Date().toISOString().slice(0, 10),
      });

      vi.spyOn(Queue, 'findByIdAndUpdate').mockResolvedValueOnce({
        _id: queue1_Id,
        currentSequence: 1,
        prefix: 'E',
        averageServiceMinutes: 10,
      });

      vi.spyOn(QueueEntry, 'countDocuments').mockResolvedValue(0);

      vi.spyOn(QueueEntry, 'create').mockResolvedValueOnce({
        _id: entry1_Id,
        queueId: queue1_Id,
        businessId: businessA_Id,
        ticketNumber: 'E001',
        sequenceNumber: 1,
        customerName: 'John Doe',
        partySize: 2,
        status: 'waiting',
        trackerToken: testTrackerToken,
        toJSON: () => ({
          id: entry1_Id,
          ticketNumber: 'E001',
          customerName: 'John Doe',
          status: 'waiting',
          trackerToken: testTrackerToken,
        }),
      });

      const res = await request(app)
        .post(`/api/v1/queues/${queue1_Id}/join`)
        .send({
          customerName: 'John Doe',
          partySize: 2,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.ticketNumber).toBe('E001');
      expect(res.body.data.trackerToken).toBe(testTrackerToken);
    });

    it('rejects joining when queue is closed or paused', async () => {
      vi.spyOn(Queue, 'findOne').mockResolvedValueOnce({
        _id: queue1_Id,
        businessId: businessA_Id,
        status: 'closed',
        isActive: true,
      });

      const res = await request(app)
        .post(`/api/v1/queues/${queue1_Id}/join`)
        .send({
          customerName: 'Late Arrival',
        });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toMatch(/closed/i);
    });
  });

  describe('Operator Call Next & Priority Routing', () => {
    it('calls next ticket atomically and assigns operator and counter', async () => {
      vi.spyOn(Queue, 'findOne').mockResolvedValueOnce({
        _id: queue1_Id,
        businessId: businessA_Id,
        isActive: true,
      });

      vi.spyOn(QueueEntry, 'findOneAndUpdate').mockReturnValueOnce({
        populate: () =>
          Promise.resolve({
            _id: entry1_Id,
            ticketNumber: 'E001',
            status: 'called',
            assignedCounter: 'Window 3',
            servedBy: userA_Id,
            customerName: 'John Doe',
            toJSON: () => ({
              id: entry1_Id,
              ticketNumber: 'E001',
              status: 'called',
              assignedCounter: 'Window 3',
            }),
          }),
      });

      const res = await request(app)
        .post(`/api/v1/queues/${queue1_Id}/call-next`)
        .set('Cookie', [`que_access_token=${tokenUserA}`])
        .send({ counterName: 'Window 3' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.ticketNumber).toBe('E001');
      expect(res.body.data.assignedCounter).toBe('Window 3');
      expect(res.body.data.status).toBe('called');
    });

    it('returns null message when no waiting tickets remain', async () => {
      vi.spyOn(Queue, 'findOne').mockResolvedValueOnce({
        _id: queue1_Id,
        businessId: businessA_Id,
        isActive: true,
      });

      vi.spyOn(QueueEntry, 'findOneAndUpdate').mockReturnValueOnce({
        populate: () => Promise.resolve(null),
      });

      const res = await request(app)
        .post(`/api/v1/queues/${queue1_Id}/call-next`)
        .set('Cookie', [`que_access_token=${tokenUserA}`])
        .send({ counterName: 'Counter 1' });

      expect(res.status).toBe(200);
      expect(res.body.data).toBeNull();
      expect(res.body.message).toMatch(/no waiting tickets/i);
    });
  });

  describe('State Machine Transitions', () => {
    it('transitions ticket from called to serving', async () => {
      const mockEntry = {
        _id: entry1_Id,
        businessId: businessA_Id,
        status: 'called',
        save: vi.fn().mockResolvedValue(true),
        toJSON: () => ({ id: entry1_Id, status: 'serving' }),
      };

      vi.spyOn(QueueEntry, 'findById').mockReturnValueOnce({
        populate: () => Promise.resolve(mockEntry),
      });

      const res = await request(app)
        .patch(`/api/v1/queue-entries/${entry1_Id}/transition`)
        .set('Cookie', [`que_access_token=${tokenUserA}`])
        .send({ action: 'serve' });

      expect(res.status).toBe(200);
      expect(mockEntry.status).toBe('serving');
      expect(mockEntry.servedAt).toBeDefined();
    });

    it('transitions ticket from serving to completed', async () => {
      const mockEntry = {
        _id: entry1_Id,
        businessId: businessA_Id,
        status: 'serving',
        save: vi.fn().mockResolvedValue(true),
        toJSON: () => ({ id: entry1_Id, status: 'completed' }),
      };

      vi.spyOn(QueueEntry, 'findById').mockReturnValueOnce({
        populate: () => Promise.resolve(mockEntry),
      });

      const res = await request(app)
        .patch(`/api/v1/queue-entries/${entry1_Id}/transition`)
        .set('Cookie', [`que_access_token=${tokenUserA}`])
        .send({ action: 'complete' });

      expect(res.status).toBe(200);
      expect(mockEntry.status).toBe('completed');
      expect(mockEntry.completedAt).toBeDefined();
    });

    it('rejects invalid state transition (cannot complete from waiting)', async () => {
      const mockEntry = {
        _id: entry1_Id,
        businessId: businessA_Id,
        status: 'waiting',
      };

      vi.spyOn(QueueEntry, 'findById').mockReturnValueOnce({
        populate: () => Promise.resolve(mockEntry),
      });

      const res = await request(app)
        .patch(`/api/v1/queue-entries/${entry1_Id}/transition`)
        .set('Cookie', [`que_access_token=${tokenUserA}`])
        .send({ action: 'complete' });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toMatch(/cannot complete ticket/i);
    });
  });

  describe('Public Tracker & TV Display Views', () => {
    it('allows guest to track ticket via trackerToken with peopleAhead and wait time', async () => {
      const mockEntry = {
        _id: entry1_Id,
        ticketNumber: 'E001',
        status: 'waiting',
        priority: 0,
        sequenceNumber: 5,
        queueId: {
          _id: queue1_Id,
          name: 'Express Check-In',
          prefix: 'E',
          status: 'open',
          averageServiceMinutes: 10,
        },
        businessId: {
          name: 'Alice Dental Clinic',
          slug: 'alice-dental-clinic',
        },
        serviceId: null,
      };

      vi.spyOn(QueueEntry, 'findOne').mockReturnValueOnce({
        populate: () => ({
          populate: () => ({
            populate: () => Promise.resolve(mockEntry),
          }),
        }),
      });

      // 2 people ahead
      vi.spyOn(QueueEntry, 'countDocuments').mockResolvedValueOnce(2);

      const res = await request(app).get(`/api/v1/queue-entries/tracker/${testTrackerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.ticket.ticketNumber).toBe('E001');
      expect(res.body.data.metrics.peopleAhead).toBe(2);
      expect(res.body.data.metrics.estimatedWaitMinutes).toBe(20);
    });

    it('returns TV display data without authentication', async () => {
      vi.spyOn(Queue, 'findOne').mockReturnValueOnce({
        populate: () =>
          Promise.resolve({
            _id: queue1_Id,
            name: 'Express Check-In',
            prefix: 'E',
            status: 'open',
            businessId: { name: 'Alice Dental Clinic' },
          }),
      });

      vi.spyOn(QueueEntry, 'find')
        .mockReturnValueOnce({
          select: () => ({
            sort: () => ({
              limit: () =>
                Promise.resolve([
                  { ticketNumber: 'E001', assignedCounter: 'Counter 1', status: 'called' },
                ]),
            }),
          }),
        })
        .mockReturnValueOnce({
          select: () => ({
            sort: () => ({
              limit: () =>
                Promise.resolve([
                  { ticketNumber: 'E002', sequenceNumber: 2, priority: 0 },
                ]),
            }),
          }),
        })
        .mockReturnValueOnce({
          select: () => ({
            sort: () => ({
              limit: () => Promise.resolve([]),
            }),
          }),
        });

      const res = await request(app).get(`/api/v1/queues/${queue1_Id}/display`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.queue.name).toBe('Express Check-In');
      expect(res.body.data.nowServing).toHaveLength(1);
      expect(res.body.data.nowServing[0].ticketNumber).toBe('E001');
      expect(res.body.data.nextUp).toHaveLength(1);
    });
  });
});
