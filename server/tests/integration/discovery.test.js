import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import Business from '../../src/models/Business.js';
import Queue from '../../src/models/Queue.js';
import QueueEntry from '../../src/models/QueueEntry.js';
import Service from '../../src/models/Service.js';
import Favorite from '../../src/models/Favorite.js';
import JoinRequest from '../../src/models/JoinRequest.js';
import User from '../../src/models/User.js';
import { signAccessToken } from '../../src/utils/security.js';
import { mockPlacesProvider } from '../../src/services/places/mock-places.provider.js';

describe('Discovery & Public Listings (Milestone 7)', () => {
  const customerId = '507f1f77bcf86cd799439055';
  const customerToken = signAccessToken({ userId: customerId, role: 'customer' });

  const mockBusinessId = '507f1f77bcf86cd7994390aa';
  const mockQueBusiness = {
    _id: mockBusinessId,
    name: 'Metropolis Dental & Wellness',
    slug: 'metropolis-dental',
    category: 'clinic',
    description: 'Premier dental practice with live queueing.',
    address: { street: '100 Main St', city: 'New York', state: 'NY', zipCode: '10001' },
    phone: '+1 (212) 555-0100',
    ratingAverage: 4.9,
    ratingCount: 42,
    status: 'active',
  };

  let favoritesStore = [];
  let joinRequestsStore = [];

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
        };
      }
      return null;
    });

    const mockQueues = [
      {
        _id: '507f1f77bcf86cd7994390c1',
        businessId: mockBusinessId,
        name: 'General Dental Queue',
        status: 'open',
        averageServiceMinutes: 15,
      },
    ];

    const mockServices = [
      {
        _id: '507f1f77bcf86cd7994390s1',
        name: 'Cleaning',
        durationMinutes: 30,
        isBookable: true,
      },
    ];

    const createMockQuery = (arr) => ({
      lean: async () => arr,
      then: (resolve, reject) => Promise.resolve(arr).then(resolve, reject),
    });

    vi.spyOn(Queue, 'find').mockImplementation(() => createMockQuery(mockQueues));
    vi.spyOn(QueueEntry, 'countDocuments').mockResolvedValue(3);
    vi.spyOn(Service, 'find').mockImplementation(() => createMockQuery(mockServices));
  });

  beforeEach(() => {
    favoritesStore = [];
    joinRequestsStore = [];

    vi.spyOn(Business, 'find').mockImplementation(() => ({
      lean: async () => [mockQueBusiness],
    }));

    vi.spyOn(Business, 'findById').mockResolvedValue(mockQueBusiness);
    vi.spyOn(Business, 'findOne').mockResolvedValue(mockQueBusiness);

    vi.spyOn(Favorite, 'find').mockImplementation((filter) => {
      let filtered = [...favoritesStore];
      if (filter.userId) {
        filtered = filtered.filter((f) => f.userId.toString() === filter.userId.toString());
      }
      return {
        select: () => ({
          lean: async () => filtered,
        }),
        populate: () => ({
          sort: async () =>
            filtered.map((f) => ({
              ...f,
              businessId: mockQueBusiness,
            })),
        }),
      };
    });

    vi.spyOn(Favorite, 'findOne').mockImplementation(async ({ userId, businessId }) => {
      return (
        favoritesStore.find(
          (f) =>
            f.userId.toString() === userId.toString() &&
            f.businessId.toString() === businessId.toString()
        ) || null
      );
    });

    vi.spyOn(Favorite, 'create').mockImplementation(async (doc) => {
      const fav = { _id: '507f1f77bcf86cd7994390f1', ...doc, createdAt: new Date() };
      favoritesStore.push(fav);
      return fav;
    });

    vi.spyOn(Favorite, 'deleteOne').mockImplementation(async ({ userId, businessId }) => {
      favoritesStore = favoritesStore.filter(
        (f) =>
          f.userId.toString() !== userId.toString() ||
          f.businessId.toString() !== businessId.toString()
      );
      return { deletedCount: 1 };
    });

    vi.spyOn(JoinRequest, 'findOne').mockImplementation(async (filter) => {
      return (
        joinRequestsStore.find(
          (r) => r.providerListingId === filter.providerListingId
        ) || null
      );
    });

    vi.spyOn(JoinRequest, 'create').mockImplementation(async (doc) => {
      const reqDoc = { _id: '507f1f77bcf86cd7994390r1', ...doc, createdAt: new Date() };
      joinRequestsStore.push(reqDoc);
      return reqDoc;
    });
  });

  it('DIS-1 & DIS-3: searches businesses and merges Que businesses with public listings', async () => {
    const res = await request(app).get('/api/v1/discovery/search?category=clinic');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.results.length).toBeGreaterThan(0);

    // First result should be the Que-registered business
    const firstResult = res.body.data.results[0];
    expect(firstResult.isOnQue).toBe(true);
    expect(firstResult.isRegistered).toBe(true);
    expect(firstResult.queueStats.hasQueue).toBe(true);
    expect(firstResult.queueStats.waitingCount).toBe(3);
  });

  it('DIS-4: public directory listings are clearly labeled as unregistered with provider attribution', async () => {
    const res = await request(app).get('/api/v1/discovery/search');

    expect(res.status).toBe(200);
    const publicItem = res.body.data.results.find((r) => !r.isOnQue);

    expect(publicItem).toBeDefined();
    expect(publicItem.isRegistered).toBe(false);
    expect(publicItem.providerAttribution).toBeDefined();
    expect(publicItem.queueStats).toBeNull(); // No queue stats on public listings
  });

  it('DIS-2: degrades gracefully if external places provider fails', async () => {
    vi.spyOn(mockPlacesProvider, 'search').mockRejectedValueOnce(new Error('Provider timeout'));

    const res = await request(app).get('/api/v1/discovery/search');

    expect(res.status).toBe(200);
    expect(res.body.data.results.length).toBeGreaterThan(0);
    expect(res.body.data.providerNotice).toContain('Showing Que businesses only');
  });

  it('DIS-7: GET /api/v1/discovery/businesses/:slugOrId returns public profile with live queues', async () => {
    const res = await request(app).get('/api/v1/discovery/businesses/metropolis-dental');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('Metropolis Dental & Wellness');
    expect(res.body.data.isOnQue).toBe(true);
    expect(res.body.data.queues).toBeDefined();
    expect(res.body.data.services).toBeDefined();
  });

  it('DIS-5: manages customer favorites (toggle and list)', async () => {
    // 1. Add favorite
    const addRes = await request(app)
      .post(`/api/v1/favorites/${mockBusinessId}`)
      .set('Authorization', `Bearer ${customerToken}`);

    expect(addRes.status).toBe(201);
    expect(addRes.body.isFavorited).toBe(true);
    expect(favoritesStore).toHaveLength(1);

    // 2. List favorites
    const listRes = await request(app)
      .get('/api/v1/favorites')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.data[0].business.name).toBe('Metropolis Dental & Wellness');

    // 3. Remove favorite
    const removeRes = await request(app)
      .delete(`/api/v1/favorites/${mockBusinessId}`)
      .set('Authorization', `Bearer ${customerToken}`);

    expect(removeRes.status).toBe(200);
    expect(favoritesStore).toHaveLength(0);
  });

  it('DIS-6: records request-to-join for unregistered public listing and prevents duplicate spam', async () => {
    // First request
    const res1 = await request(app)
      .post('/api/v1/discovery/listings/mock-place-101/request-to-join')
      .send({
        businessName: 'Gotham Central Health Center',
        requesterEmail: 'jane@example.com',
      });

    expect(res1.status).toBe(201);
    expect(joinRequestsStore).toHaveLength(1);

    // Duplicate request is acknowledged without creating duplicate record
    const res2 = await request(app)
      .post('/api/v1/discovery/listings/mock-place-101/request-to-join')
      .send({
        businessName: 'Gotham Central Health Center',
        requesterEmail: 'jane@example.com',
      });

    expect(res2.status).toBe(200);
    expect(joinRequestsStore).toHaveLength(1); // Deduped!
  });
});
