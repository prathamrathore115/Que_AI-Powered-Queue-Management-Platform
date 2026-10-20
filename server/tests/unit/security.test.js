import { describe, it, expect } from 'vitest';
import {
  hashPassword,
  verifyPassword,
  generateRandomToken,
  hashToken,
  signAccessToken,
  verifyAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  getCookieOptions,
} from '../../src/utils/security.js';

describe('Security Utilities', () => {
  describe('Password Hashing with Argon2id', () => {
    it('hashes passwords into argon2 format and verifies correctly', async () => {
      const password = 'StrongPassword123!';
      const hash = await hashPassword(password);

      expect(hash).toMatch(/^\$argon2id\$/);
      expect(await verifyPassword(hash, password)).toBe(true);
      expect(await verifyPassword(hash, 'WrongPassword123!')).toBe(false);
    });

    it('generates different hashes for identical passwords due to salt', async () => {
      const password = 'Password123';
      const hash1 = await hashPassword(password);
      const hash2 = await hashPassword(password);

      expect(hash1).not.toBe(hash2);
      expect(await verifyPassword(hash1, password)).toBe(true);
      expect(await verifyPassword(hash2, password)).toBe(true);
    });
  });

  describe('Cryptographic Tokens', () => {
    it('generates hex random tokens of specified length', () => {
      const token1 = generateRandomToken(16);
      const token2 = generateRandomToken(32);

      expect(token1).toHaveLength(32); // 16 bytes = 32 hex chars
      expect(token2).toHaveLength(64); // 32 bytes = 64 hex chars
      expect(token1).not.toBe(token2);
    });

    it('produces consistent SHA-256 hashes', () => {
      const raw = 'test-token-value';
      const hash1 = hashToken(raw);
      const hash2 = hashToken(raw);

      expect(hash1).toHaveLength(64);
      expect(hash1).toBe(hash2);
    });
  });

  describe('JWT Access & Refresh Tokens', () => {
    it('signs and verifies access tokens properly', () => {
      const payload = { userId: '507f1f77bcf86cd799439011', role: 'customer' };
      const token = signAccessToken(payload);

      expect(token).toBeDefined();
      const decoded = verifyAccessToken(token);

      expect(decoded.userId).toBe(payload.userId);
      expect(decoded.role).toBe(payload.role);
    });

    it('rejects tampered access tokens', () => {
      const payload = { userId: '507f1f77bcf86cd799439011', role: 'customer' };
      const token = signAccessToken(payload);
      const tampered = token.slice(0, -5) + 'xxxxx';

      expect(verifyAccessToken(tampered)).toBeNull();
    });

    it('signs and verifies refresh tokens', () => {
      const payload = { userId: '507f1f77bcf86cd799439011', token: 'raw-refresh-code' };
      const token = signRefreshToken(payload);

      expect(token).toBeDefined();
      const decoded = verifyRefreshToken(token);

      expect(decoded.userId).toBe(payload.userId);
      expect(decoded.token).toBe(payload.token);
    });
  });

  describe('Cookie Options', () => {
    it('sets httpOnly, path and proper expiration', () => {
      const accessCookie = getCookieOptions(false);
      expect(accessCookie.httpOnly).toBe(true);
      expect(accessCookie.path).toBe('/');
      expect(accessCookie.maxAge).toBe(15 * 60 * 1000);

      const refreshCookie = getCookieOptions(true);
      expect(refreshCookie.httpOnly).toBe(true);
      expect(refreshCookie.path).toBe('/api/v1/auth');
      expect(refreshCookie.maxAge).toBe(7 * 24 * 60 * 60 * 1000);
    });
  });
});
