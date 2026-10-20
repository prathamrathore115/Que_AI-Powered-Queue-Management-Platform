import { describe, it, expect } from 'vitest';
import {
  registerSchema,
  loginSchema,
  createBusinessSchema,
  createQueueSchema,
  joinQueueSchema,
  objectIdSchema,
} from '../../../shared/schemas.js';

describe('Shared Zod Schemas', () => {
  describe('objectIdSchema', () => {
    it('validates 24-character hex strings', () => {
      expect(objectIdSchema.safeParse('507f1f77bcf86cd799439011').success).toBe(true);
      expect(objectIdSchema.safeParse('invalid-id').success).toBe(false);
      expect(objectIdSchema.safeParse('12345').success).toBe(false);
    });
  });

  describe('registerSchema', () => {
    it('accepts valid registration data', () => {
      const valid = {
        email: 'user@example.com',
        password: 'Password123!',
        fullName: 'Jane Doe',
        role: 'customer',
      };
      const result = registerSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('rejects passwords shorter than 8 chars', () => {
      const invalid = {
        email: 'user@example.com',
        password: 'Pass1',
        fullName: 'Jane Doe',
      };
      const result = registerSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });

    it('rejects invalid email formats', () => {
      const invalid = {
        email: 'not-an-email',
        password: 'Password123',
        fullName: 'Jane Doe',
      };
      const result = registerSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });
  });

  describe('loginSchema', () => {
    it('validates email and password presence', () => {
      expect(loginSchema.safeParse({ email: 'test@que.local', password: 'secret' }).success).toBe(true);
      expect(loginSchema.safeParse({ email: '', password: 'secret' }).success).toBe(false);
      expect(loginSchema.safeParse({ email: 'test@que.local', password: '' }).success).toBe(false);
    });
  });

  describe('createBusinessSchema', () => {
    it('accepts valid business registration payload', () => {
      const payload = {
        name: 'Apex Dental Care',
        slug: 'apex-dental-care',
        category: 'clinic',
        phone: '+1-555-0199',
        email: 'contact@apexdental.com',
        address: {
          street: '123 Main St',
          city: 'Boston',
          state: 'MA',
          zipCode: '02108',
          country: 'US',
        },
        timeZone: 'America/New_York',
      };
      const result = createBusinessSchema.safeParse(payload);
      expect(result.success).toBe(true);
    });

    it('rejects non-url-safe slugs', () => {
      const payload = {
        name: 'Apex Dental Care',
        slug: 'Apex Dental Care!',
        category: 'clinic',
        phone: '+1-555-0199',
        email: 'contact@apexdental.com',
        address: { street: '123 Main St', city: 'Boston' },
      };
      const result = createBusinessSchema.safeParse(payload);
      expect(result.success).toBe(false);
    });
  });

  describe('joinQueueSchema', () => {
    it('accepts valid queue join request', () => {
      const valid = {
        queueId: '507f1f77bcf86cd799439011',
        customerName: 'Marcus Brown',
        customerPhone: '+1-555-4321',
        partySize: 2,
      };
      const result = joinQueueSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });
  });
});
