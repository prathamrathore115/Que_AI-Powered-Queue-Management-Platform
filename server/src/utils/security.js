import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import env from '../config/env.js';

// ── Argon2id Password Hashing ──
const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 65536, // 64 MB
  timeCost: 3,       // 3 iterations
  parallelism: 4,
};

export async function hashPassword(plainPassword) {
  return argon2.hash(plainPassword, ARGON2_OPTIONS);
}

export async function verifyPassword(hash, plainPassword) {
  try {
    return await argon2.verify(hash, plainPassword);
  } catch {
    return false;
  }
}

// ── Cryptographic Tokens ──
export function generateRandomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

// ── JWT Access & Refresh Tokens ──
export function signAccessToken(payload) {
  return jwt.sign(payload, env.ACCESS_TOKEN_SECRET, {
    expiresIn: env.ACCESS_TOKEN_LIFETIME,
  });
}

export function verifyAccessToken(token) {
  try {
    return jwt.verify(token, env.ACCESS_TOKEN_SECRET);
  } catch {
    return null;
  }
}

export function signRefreshToken(payload) {
  return jwt.sign(payload, env.REFRESH_TOKEN_SECRET, {
    expiresIn: env.REFRESH_TOKEN_LIFETIME,
  });
}

export function verifyRefreshToken(token) {
  try {
    return jwt.verify(token, env.REFRESH_TOKEN_SECRET);
  } catch {
    return null;
  }
}

// ── Cookie Options Helper ──
export function getCookieOptions(isRefreshToken = false) {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd || env.COOKIE_SECURE,
    sameSite: isProd ? 'strict' : 'lax',
    domain: env.COOKIE_DOMAIN !== 'localhost' ? env.COOKIE_DOMAIN : undefined,
    path: isRefreshToken ? '/api/v1/auth' : '/',
    maxAge: isRefreshToken ? 7 * 24 * 60 * 60 * 1000 : 15 * 60 * 1000,
  };
}

export function getCsrfCookieOptions() {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: false, // Accessible to JavaScript so client can send in X-CSRF-Token header
    secure: isProd || env.COOKIE_SECURE,
    sameSite: isProd ? 'strict' : 'lax',
    domain: env.COOKIE_DOMAIN !== 'localhost' ? env.COOKIE_DOMAIN : undefined,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}
