import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import Business from '../../src/models/Business.js';
import Service from '../../src/models/Service.js';
import Appointment from '../../src/models/Appointment.js';
import SlotHold from '../../src/models/SlotHold.js';
import Queue from '../../src/models/Queue.js';
import QueueEntry from '../../src/models/QueueEntry.js';
import User from '../../src/models/User.js';
import BusinessMembership from '../../src/models/BusinessMembership.js';
import { appointmentsService } from '../../src/modules/appointments/appointments.service.js';
import { signAccessToken } from '../../src/utils/security.js';
import * as socketModule from '../../src/realtime/socket.js';

describe('Appointments & Booking Engine (Milestone 6)', () => {
  const businessId = '507f1f77bcf86cd7994390aa';
  const serviceId = '507f1f77bcf86cd7994390s1';
  const staffId = '507f1f77bcf86cd799439099';
  const customerId = '507f1f77bcf86cd799439055';
  const queueId = '507f1f77bcf86cd7994390c1';

  const customerToken = signAccessToken({ userId: customerId, role: 'customer' });
  const staffToken = signAccessToken({ userId: staffId, role: 'business_owner' });

  const mockBusiness = {
    _id: businessId,
    name: 'Metropolis Dental & Wellness',
    slug: 'metropolis-dental',
    timezone: 'America/New_York',
    status: 'active',
    openingHours: [
      { dayOfWeek: 0, open: '09:00', close: '17:00', isClosed: true }, // Sun closed
      { dayOfWeek: 1, open: '09:00', close: '17:00', isClosed: false }, // Mon 9-5
      { dayOfWeek: 2, open: '09:00', close: '17:00', isClosed: false },
      { dayOfWeek: 3, open: '09:00', close: '17:00', isClosed: false },
      { dayOfWeek: 4, open: '09:00', close: '17:00', isClosed: false },
      { dayOfWeek: 5, open: '09:00', close: '17:00', isClosed: false },
      { dayOfWeek: 6, open: '10:00', close: '14:00', isClosed: false },
    ],
    holidayDates: [{ date: '2026-12-25', reason: 'Christmas Day' }],
    toJSON: () => ({ id: businessId, name: 'Metropolis Dental & Wellness' }),
  };

  const mockService = {
    _id: serviceId,
    businessId,
    name: 'Teeth Cleaning & Checkup',
    durationMinutes: 30,
    bufferMinutes: 10,
    price: 120,
    isActive: true,
    isBookable: true,
    toJSON: () => ({ id: serviceId, name: 'Teeth Cleaning & Checkup', durationMinutes: 30 }),
  };

  let appointmentsStore = [];
  let holdsStore = [];

  beforeAll(() => {
    vi.spyOn(socketModule, 'broadcastToRoom').mockImplementation(() => {});

    vi.spyOn(User, 'findById').mockImplementation(async (id) => {
      if (id.toString() === customerId) {
        return {
          _id: customerId,
          name: 'Jane Customer',
          email: 'jane@example.com',
          globalRole: 'customer',
          isActive: true,
          isEmailVerified: true,
        };
      }
      if (id.toString() === staffId) {
        return {
          _id: staffId,
          name: 'Dr. John Staff',
          email: 'staff@metropolis.com',
          globalRole: 'business_owner',
          isActive: true,
          isEmailVerified: true,
        };
      }
      return null;
    });

    vi.spyOn(Business, 'findById').mockImplementation(async (id) => {
      if (id.toString() === businessId) return mockBusiness;
      return null;
    });

    vi.spyOn(Service, 'findOne').mockImplementation(async (filter) => {
      if (filter._id.toString() === serviceId) return mockService;
      return null;
    });

    vi.spyOn(BusinessMembership, 'findOne').mockImplementation(async ({ businessId: bId, userId: uId }) => {
      if (bId.toString() === businessId && uId.toString() === staffId) {
        return {
          _id: '507f1f77bcf86cd7994390m1',
          businessId,
          userId: staffId,
          role: 'owner',
          status: 'active',
          permissions: ['appointments.manage', 'queues.manage'],
        };
      }
      return null;
    });
  });

  beforeEach(() => {
    appointmentsStore = [];
    holdsStore = [];

    const createMockQuery = (result) => {
      const query = {
        populate: () => query,
        sort: () => query,
        skip: () => query,
        limit: () => query,
        then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
        catch: (reject) => Promise.resolve(result).catch(reject),
      };
      return query;
    };

    vi.spyOn(Appointment, 'find').mockImplementation((filter) => {
      let filtered = [...appointmentsStore];
      if (filter.businessId) {
        filtered = filtered.filter((a) => a.businessId.toString() === filter.businessId.toString());
      }
      if (filter.userId) {
        filtered = filtered.filter((a) => a.userId && a.userId.toString() === filter.userId.toString());
      }
      return createMockQuery(filtered);
    });

    vi.spyOn(Appointment, 'countDocuments').mockImplementation(async () => appointmentsStore.length);

    vi.spyOn(Appointment, 'findOne').mockImplementation(async (filter) => {
      if (filter.businessId && filter.scheduledStartTime && filter.scheduledEndTime) {
        const start = new Date(filter.scheduledEndTime.$gt);
        const end = new Date(filter.scheduledStartTime.$lt);
        return appointmentsStore.find(
          (a) =>
            a.businessId.toString() === filter.businessId.toString() &&
            (!filter.status?.$nin || !filter.status.$nin.includes(a.status)) &&
            new Date(a.scheduledStartTime) < end &&
            new Date(a.scheduledEndTime) > start
        ) || null;
      }
      return null;
    });

    vi.spyOn(Appointment, 'findById').mockImplementation((id) => {
      const found = appointmentsStore.find((a) => a._id.toString() === id.toString());
      if (!found) return createMockQuery(null);
      const doc = {
        ...found,
        save: async function () {
          return this;
        },
      };
      return createMockQuery(doc);
    });

    vi.spyOn(Appointment, 'create').mockImplementation(async (doc) => {
      const appt = {
        _id: '507f1f77bcf86cd7994390' + (appointmentsStore.length + 10),
        ...doc,
        createdAt: new Date(),
        toJSON: function () {
          return { id: this._id, ...this };
        },
      };
      appointmentsStore.push(appt);
      return appt;
    });

    vi.spyOn(SlotHold, 'find').mockImplementation(async () => holdsStore);

    vi.spyOn(SlotHold, 'findOne').mockImplementation(async (filter) => {
      if (filter.holdToken) {
        return holdsStore.find((h) => h.holdToken === filter.holdToken) || null;
      }
      return null;
    });

    vi.spyOn(SlotHold, 'create').mockImplementation(async (doc) => {
      const hold = {
        _id: '507f1f77bcf86cd7994390h' + (holdsStore.length + 1),
        holdToken: 'HOLD-abc-123-' + Date.now(),
        ...doc,
      };
      holdsStore.push(hold);
      return hold;
    });

    vi.spyOn(SlotHold, 'deleteOne').mockImplementation(async (filter) => {
      if (filter.holdToken) {
        holdsStore = holdsStore.filter((h) => h.holdToken !== filter.holdToken);
      }
      return { deletedCount: 1 };
    });
  });

  it('APT-1: calculates available slots within business opening hours', async () => {
    // 2026-10-26 is a Monday (business is open 09:00 - 17:00)
    const availability = await appointmentsService.getAvailability({
      businessId,
      serviceId,
      date: '2026-10-26',
    });

    expect(availability.isClosed).toBe(false);
    expect(availability.isHoliday).toBe(false);
    expect(availability.slots.length).toBeGreaterThan(0);
    expect(availability.slots[0].time).toBe('09:00');
    expect(availability.slots[0].durationMinutes).toBe(30);
  });

  it('APT-1: respects holiday dates and returns empty slot list', async () => {
    const availability = await appointmentsService.getAvailability({
      businessId,
      serviceId,
      date: '2026-12-25', // Holiday
    });

    expect(availability.isHoliday).toBe(true);
    expect(availability.holidayReason).toBe('Christmas Day');
    expect(availability.slots).toHaveLength(0);
  });

  it('APT-3: creates 5-minute temporary slot hold to prevent concurrent booking races', async () => {
    const hold = await appointmentsService.holdSlot({
      businessId,
      serviceId,
      startTime: '2026-10-26T10:00:00.000Z',
      userId: customerId,
    });

    expect(hold.holdToken).toBeDefined();
    expect(hold.expiresAt).toBeDefined();
    expect(holdsStore).toHaveLength(1);
  });

  it('APT-2: books appointment and removes slot hold', async () => {
    const hold = await appointmentsService.holdSlot({
      businessId,
      serviceId,
      startTime: '2026-10-26T11:00:00.000Z',
      userId: customerId,
    });

    const appt = await appointmentsService.bookAppointment({
      businessId,
      serviceId,
      startTime: '2026-10-26T11:00:00.000Z',
      holdToken: hold.holdToken,
      customerName: 'Alice Smith',
      customerEmail: 'alice@example.com',
      customerPhone: '+1-555-0199',
      userId: customerId,
    });

    expect(appt.confirmationCode).toMatch(/^APT-/);
    expect(appt.status).toBe('confirmed');
    expect(appointmentsStore).toHaveLength(1);
    expect(holdsStore).toHaveLength(0); // Hold cleaned up
  });

  it('APT-2: rejects conflicting booking for the same time slot with ConflictError', async () => {
    // Existing appointment at 14:00
    appointmentsStore.push({
      _id: '507f1f77bcf86cd799439099',
      businessId,
      serviceId,
      scheduledStartTime: new Date('2026-10-26T14:00:00.000Z'),
      scheduledEndTime: new Date('2026-10-26T14:30:00.000Z'),
      status: 'confirmed',
    });

    await expect(
      appointmentsService.bookAppointment({
        businessId,
        serviceId,
        startTime: '2026-10-26T14:15:00.000Z', // Overlaps
        customerName: 'Bob Conflict',
        userId: customerId,
      })
    ).rejects.toThrow('This slot is no longer available');
  });

  it('APT-4: cancels appointment and updates status', async () => {
    const apptDoc = {
      _id: '507f1f77bcf86cd799439088',
      businessId: mockBusiness,
      serviceId: mockService,
      scheduledStartTime: new Date('2026-10-26T15:00:00.000Z'),
      scheduledEndTime: new Date('2026-10-26T15:30:00.000Z'),
      status: 'confirmed',
      confirmationCode: 'APT-TEST01',
      customerName: 'Charlie',
      toJSON: function () {
        return { id: this._id, ...this };
      },
    };
    appointmentsStore.push(apptDoc);

    const cancelled = await appointmentsService.cancelAppointment(apptDoc._id, {
      reason: 'Schedule conflict',
      cancelledBy: customerId,
    });

    expect(cancelled.status).toBe('cancelled');
    expect(cancelled.cancellationReason).toBe('Schedule conflict');
  });

  it('APT-6: checks in to appointment and links to queue with high priority', async () => {
    const apptDoc = {
      _id: '507f1f77bcf86cd799439077',
      businessId: mockBusiness,
      serviceId: mockService,
      scheduledStartTime: new Date('2026-10-26T16:00:00.000Z'),
      scheduledEndTime: new Date('2026-10-26T16:30:00.000Z'),
      status: 'confirmed',
      confirmationCode: 'APT-CHK01',
      customerName: 'Diana Prince',
      customerPhone: '+1-555-0188',
      customerEmail: 'diana@example.com',
      toJSON: function () {
        return { id: this._id, ...this };
      },
    };
    appointmentsStore.push(apptDoc);

    vi.spyOn(Queue, 'findOne').mockResolvedValue({
      _id: queueId,
      businessId,
      name: 'General Queue',
      prefix: 'A',
      currentSequenceNumber: 5,
    });

    vi.spyOn(Queue, 'findByIdAndUpdate').mockResolvedValue({
      _id: queueId,
      currentSequenceNumber: 6,
      prefix: 'A',
    });

    vi.spyOn(QueueEntry, 'create').mockImplementation(async (entryData) => ({
      _id: '507f1f77bcf86cd7994390e1',
      ...entryData,
      toJSON: () => entryData,
    }));

    const result = await appointmentsService.checkInAppointment(apptDoc._id, {
      queueId,
      userId: customerId,
    });

    expect(result.appointment.status).toBe('checked_in');
    expect(result.queueEntry).toBeDefined();
    expect(result.queueEntry.ticketNumber).toBe('A006');
    expect(result.queueEntry.source).toBe('appointment_checkin');
    expect(result.queueEntry.priority).toBe(10); // Elevated priority
  });

  it('APT-7: generates valid iCalendar .ics format with RFC 5545 headers', async () => {
    const apptDoc = {
      _id: '507f1f77bcf86cd799439066',
      businessId: mockBusiness,
      serviceId: mockService,
      scheduledStartTime: new Date('2026-10-26T10:00:00.000Z'),
      scheduledEndTime: new Date('2026-10-26T10:30:00.000Z'),
      status: 'confirmed',
      confirmationCode: 'APT-ICS01',
      customerName: 'Eve Calendar',
      toJSON: function () {
        return { id: this._id, ...this };
      },
    };
    appointmentsStore.push(apptDoc);

    const ics = await appointmentsService.generateICS(apptDoc._id);

    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('SUMMARY:Teeth Cleaning & Checkup at Metropolis Dental & Wellness');
    expect(ics).toContain('END:VEVENT');
    expect(ics).toContain('END:VCALENDAR');
  });

  it('GET /api/v1/appointments/my-bookings requires authentication', async () => {
    const res = await request(app).get('/api/v1/appointments/my-bookings');
    expect(res.status).toBe(401);
  });

  it('GET /api/v1/appointments/my-bookings returns customer bookings list', async () => {
    const res = await request(app)
      .get('/api/v1/appointments/my-bookings?type=upcoming')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.appointments).toBeDefined();
  });
});
