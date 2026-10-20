import { describe, it, expect, vi, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import Business from '../../src/models/Business.js';
import BusinessMembership, { ALL_PERMISSIONS } from '../../src/models/BusinessMembership.js';
import User from '../../src/models/User.js';
import Service from '../../src/models/Service.js';
import { signAccessToken } from '../../src/utils/security.js';

describe('Business Setup & Tenant Isolation (Milestone 3)', () => {
  const userA_Id = '507f1f77bcf86cd799439011';
  const userB_Id = '507f1f77bcf86cd799439022';

  const tokenUserA = signAccessToken({ userId: userA_Id, role: 'business_owner' });
  const tokenUserB = signAccessToken({ userId: userB_Id, role: 'business_owner' });

  const businessA_Id = '507f1f77bcf86cd7994390aa';
  const businessB_Id = '507f1f77bcf86cd7994390bb';

  beforeAll(() => {
    // Mock User queries
    vi.spyOn(User, 'findById').mockImplementation(async (id) => {
      if (id.toString() === userA_Id) {
        return {
          _id: userA_Id,
          name: 'Owner Alice',
          email: 'alice@business-a.com',
          globalRole: 'business_owner',
          isActive: true,
          isEmailVerified: true,
        };
      }
      if (id.toString() === userB_Id) {
        return {
          _id: userB_Id,
          name: 'Owner Bob',
          email: 'bob@business-b.com',
          globalRole: 'business_owner',
          isActive: true,
          isEmailVerified: true,
        };
      }
      return null;
    });

    // Mock Business queries
    vi.spyOn(Business, 'findById').mockImplementation(async (id) => {
      if (id.toString() === businessA_Id) {
        return {
          _id: businessA_Id,
          name: 'Alice Dental Clinic',
          slug: 'alice-dental-clinic',
          ownerId: userA_Id,
          status: 'active',
          category: 'clinic',
          timezone: 'America/New_York',
          toJSON: () => ({ id: businessA_Id, name: 'Alice Dental Clinic', slug: 'alice-dental-clinic' }),
        };
      }
      if (id.toString() === businessB_Id) {
        return {
          _id: businessB_Id,
          name: 'Bob Barbershop',
          slug: 'bob-barbershop',
          ownerId: userB_Id,
          status: 'active',
          category: 'salon_barber',
          timezone: 'America/New_York',
          toJSON: () => ({ id: businessB_Id, name: 'Bob Barbershop', slug: 'bob-barbershop' }),
        };
      }
      return null;
    });

    vi.spyOn(Business, 'findOne').mockImplementation(async (query) => {
      if (query.slug === 'alice-dental-clinic') {
        return {
          _id: businessA_Id,
          name: 'Alice Dental Clinic',
          slug: 'alice-dental-clinic',
          toJSON: () => ({ id: businessA_Id, name: 'Alice Dental Clinic' }),
        };
      }
      return null;
    });

    // Mock BusinessMembership queries (Alice belongs to A; Bob belongs to B)
    vi.spyOn(BusinessMembership, 'findOne').mockImplementation(async (query) => {
      if (query.businessId?.toString() === businessA_Id && query.userId?.toString() === userA_Id) {
        return {
          _id: 'membership-a-1',
          businessId: businessA_Id,
          userId: userA_Id,
          role: 'owner',
          permissions: ALL_PERMISSIONS,
          status: 'active',
        };
      }
      if (query.businessId?.toString() === businessB_Id && query.userId?.toString() === userB_Id) {
        return {
          _id: 'membership-b-1',
          businessId: businessB_Id,
          userId: userB_Id,
          role: 'owner',
          permissions: ALL_PERMISSIONS,
          status: 'active',
        };
      }
      // Cross-tenant access: returns null!
      return null;
    });
  });

  describe('Public Profile', () => {
    it('GET /api/v1/businesses/by-slug/:slug returns public profile without auth', async () => {
      const res = await request(app).get('/api/v1/businesses/by-slug/alice-dental-clinic');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Alice Dental Clinic');
    });
  });

  describe('Authorized Tenant Access', () => {
    it('User A can access details of Business A', async () => {
      const res = await request(app)
        .get(`/api/v1/businesses/${businessA_Id}`)
        .set('Authorization', `Bearer ${tokenUserA}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Alice Dental Clinic');
    });
  });

  describe('Strict Tenant Isolation (BIZ-5, Section 19.3)', () => {
    it('User B is FORBIDDEN from viewing Business A details', async () => {
      const res = await request(app)
        .get(`/api/v1/businesses/${businessA_Id}`)
        .set('Authorization', `Bearer ${tokenUserB}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });

    it('User B is FORBIDDEN from updating Business A profile or hours', async () => {
      const res = await request(app)
        .patch(`/api/v1/businesses/${businessA_Id}`)
        .set('Authorization', `Bearer ${tokenUserB}`)
        .send({ name: 'Hacked Name' });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });

    it('User B is FORBIDDEN from creating services in Business A', async () => {
      const res = await request(app)
        .post(`/api/v1/businesses/${businessA_Id}/services`)
        .set('Authorization', `Bearer ${tokenUserB}`)
        .send({
          name: 'Unauthorized Service',
          durationMinutes: 30,
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });

    it('User B is FORBIDDEN from inspecting or inviting staff to Business A', async () => {
      const res = await request(app)
        .get(`/api/v1/businesses/${businessA_Id}/members`)
        .set('Authorization', `Bearer ${tokenUserB}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });
  });

  describe('Service Duration & Buffer Validation (BIZ-4)', () => {
    it('rejects services with duration <= 0', async () => {
      const res = await request(app)
        .post(`/api/v1/businesses/${businessA_Id}/services`)
        .set('Authorization', `Bearer ${tokenUserA}`)
        .send({
          name: 'Invalid Duration Service',
          durationMinutes: 0,
          bufferMinutes: 5,
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });
});
