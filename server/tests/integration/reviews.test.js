import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import Business from '../../src/models/Business.js';
import BusinessMembership from '../../src/models/BusinessMembership.js';
import Review from '../../src/models/Review.js';
import QueueEntry from '../../src/models/QueueEntry.js';
import Appointment from '../../src/models/Appointment.js';
import User from '../../src/models/User.js';
import { signAccessToken } from '../../src/utils/security.js';

describe('Reviews & Ratings (Milestone 8)', () => {
  const customerId = '507f1f77bcf86cd799439055';
  const customerToken = signAccessToken({ userId: customerId, role: 'customer' });

  const otherCustomerId = '507f1f77bcf86cd799439066';
  const otherCustomerToken = signAccessToken({ userId: otherCustomerId, role: 'customer' });

  const ownerId = '507f1f77bcf86cd799439001';
  const ownerToken = signAccessToken({ userId: ownerId, role: 'business_owner' });

  const businessId = '507f1f77bcf86cd7994390aa';
  let mockBusiness = {
    _id: businessId,
    name: 'Gotham City Clinic',
    slug: 'gotham-clinic',
    ratingAverage: 0,
    ratingCount: 0,
  };

  const completedQueueEntryId = '507f1f77bcf86cd7994390e1';
  const inProgressQueueEntryId = '507f1f77bcf86cd7994390e2';

  let reviewsStore = [];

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
      if (id.toString() === customerId) {
        return { _id: customerId, name: 'Customer Bruce', globalRole: 'customer', isActive: true };
      }
      if (id.toString() === otherCustomerId) {
        return { _id: otherCustomerId, name: 'Customer Selina', globalRole: 'customer', isActive: true };
      }
      if (id.toString() === ownerId) {
        return { _id: ownerId, name: 'Owner Wayne', globalRole: 'business_owner', isActive: true };
      }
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

    vi.spyOn(QueueEntry, 'findOne').mockImplementation(async (filter) => {
      if (filter._id?.toString() === completedQueueEntryId) {
        return {
          _id: completedQueueEntryId,
          businessId,
          userId: customerId,
          status: 'completed',
        };
      }
      if (filter._id?.toString() === inProgressQueueEntryId) {
        return {
          _id: inProgressQueueEntryId,
          businessId,
          userId: customerId,
          status: 'waiting',
        };
      }
      return null;
    });

    vi.spyOn(Appointment, 'findOne').mockImplementation(async () => null);
  });

  beforeEach(() => {
    reviewsStore = [];
    mockBusiness = {
      _id: businessId,
      name: 'Gotham City Clinic',
      slug: 'gotham-clinic',
      ratingAverage: 0,
      ratingCount: 0,
    };

    vi.spyOn(Business, 'findById').mockResolvedValue(mockBusiness);
    vi.spyOn(Business, 'findByIdAndUpdate').mockImplementation(async (id, update) => {
      Object.assign(mockBusiness, update);
      return mockBusiness;
    });

    vi.spyOn(Review, 'find').mockImplementation((filter = {}) => {
      let filtered = [...reviewsStore];
      if (filter.businessId) {
        filtered = filtered.filter((r) => r.businessId.toString() === filter.businessId.toString());
      }
      if (filter.moderationStatus) {
        filtered = filtered.filter((r) => r.moderationStatus === filter.moderationStatus);
      }
      return createMockQuery(filtered);
    });

    vi.spyOn(Review, 'countDocuments').mockImplementation(async (filter = {}) => {
      let filtered = [...reviewsStore];
      if (filter.businessId) {
        filtered = filtered.filter((r) => r.businessId.toString() === filter.businessId.toString());
      }
      if (filter.moderationStatus) {
        filtered = filtered.filter((r) => r.moderationStatus === filter.moderationStatus);
      }
      return filtered.length;
    });

    vi.spyOn(Review, 'findOne').mockImplementation(async (filter = {}) => {
      if (filter._id) {
        return reviewsStore.find((r) => r._id.toString() === filter._id.toString()) || null;
      }
      if (filter.queueEntryId) {
        return reviewsStore.find((r) => r.queueEntryId?.toString() === filter.queueEntryId.toString()) || null;
      }
      return null;
    });

    vi.spyOn(Review, 'create').mockImplementation(async (doc) => {
      const reviewDoc = {
        _id: '507f1f77bcf86cd7994390r1',
        ...doc,
        save: async function () {
          return this;
        },
        createdAt: new Date(),
      };
      reviewsStore.push(reviewDoc);
      return reviewDoc;
    });
  });

  it('REV-1: allows customer to review after a verified completed visit and updates business rating', async () => {
    const res = await request(app)
      .post(`/api/v1/businesses/${businessId}/reviews`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        rating: 5,
        comment: 'Outstanding care and fast queue turnaround!',
        queueEntryId: completedQueueEntryId,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.rating).toBe(5);
    expect(res.body.data.isVerifiedVisit).toBe(true);
    expect(reviewsStore).toHaveLength(1);

    // Business rating updated
    expect(mockBusiness.ratingAverage).toBe(5);
    expect(mockBusiness.ratingCount).toBe(1);
  });

  it('REV-2: rejects review submission for visit that is still in progress / not completed', async () => {
    const res = await request(app)
      .post(`/api/v1/businesses/${businessId}/reviews`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        rating: 4,
        comment: 'Still waiting',
        queueEntryId: inProgressQueueEntryId,
      });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toContain('only review after your visit is completed');
  });

  it('REV-3: prevents duplicate reviews for the same qualifying visit (409 Conflict)', async () => {
    // First review
    await request(app)
      .post(`/api/v1/businesses/${businessId}/reviews`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        rating: 5,
        comment: 'Great service',
        queueEntryId: completedQueueEntryId,
      });

    // Second review on same queueEntryId
    const res2 = await request(app)
      .post(`/api/v1/businesses/${businessId}/reviews`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        rating: 4,
        comment: 'Trying to review again',
        queueEntryId: completedQueueEntryId,
      });

    expect(res2.status).toBe(409);
    expect(res2.body.error.message).toContain('already been submitted');
  });

  it('REV-4: lists published reviews with star rating breakdown', async () => {
    reviewsStore.push(
      {
        _id: '507f1f77bcf86cd7994390r1',
        businessId,
        rating: 5,
        comment: 'Loved it',
        moderationStatus: 'published',
        userId: { name: 'Alice' },
      },
      {
        _id: '507f1f77bcf86cd7994390r2',
        businessId,
        rating: 4,
        comment: 'Good',
        moderationStatus: 'published',
        userId: { name: 'Bob' },
      },
      {
        _id: '507f1f77bcf86cd7994390r3',
        businessId,
        rating: 1,
        comment: 'Hidden spam',
        moderationStatus: 'hidden',
        userId: { name: 'Spammer' },
      }
    );

    const res = await request(app).get(`/api/v1/businesses/${businessId}/reviews`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    // Public listing only shows published reviews
    expect(res.body.data.reviews).toHaveLength(2);
    expect(res.body.data.ratingSummary.breakdown['5']).toBe(1);
    expect(res.body.data.ratingSummary.breakdown['4']).toBe(1);
    expect(res.body.data.ratingSummary.breakdown['1']).toBe(0); // Hidden not counted in breakdown
  });

  it('REV-5: allows business owner to post public reply to a review', async () => {
    const review = {
      _id: '507f1f77bcf86cd7994390r1',
      businessId,
      rating: 5,
      comment: 'Doctor was super friendly!',
      moderationStatus: 'published',
      businessReply: null,
      save: async function () {
        return this;
      },
    };
    reviewsStore.push(review);

    const res = await request(app)
      .patch(`/api/v1/businesses/${businessId}/reviews/${review._id}/reply`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ text: 'Thank you for your warm feedback Bruce!' });

    expect(res.status).toBe(200);
    expect(review.businessReply).toBeDefined();
    expect(review.businessReply.text).toBe('Thank you for your warm feedback Bruce!');
    expect(review.businessReply.repliedBy).toBe(ownerId);
  });

  it('REV-6: allows business owner to moderate review status (flag/hide)', async () => {
    const review = {
      _id: '507f1f77bcf86cd7994390r1',
      businessId,
      rating: 1,
      comment: 'Inappropriate language',
      moderationStatus: 'published',
      save: async function () {
        return this;
      },
    };
    reviewsStore.push(review);

    const res = await request(app)
      .patch(`/api/v1/businesses/${businessId}/reviews/${review._id}/moderate`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'hidden' });

    expect(res.status).toBe(200);
    expect(review.moderationStatus).toBe('hidden');
  });
});
