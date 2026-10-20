import User from '../../models/User.js';
import RefreshSession from '../../models/RefreshSession.js';
import VerificationToken from '../../models/VerificationToken.js';
import {
  hashPassword,
  verifyPassword,
  generateRandomToken,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../../utils/security.js';
import {
  AppError,
  ValidationError,
  AuthenticationError,
  ConflictError,
} from '../../utils/errors.js';
import { sendVerificationEmail, sendPasswordResetEmail } from '../../services/email.service.js';
import { logger } from '../../utils/logger.js';

export class AuthService {
  /**
   * Register a new user
   */
  async register({ email, password, fullName, phone, role = 'customer' }) {
    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      throw new ConflictError('An account with this email address already exists');
    }

    const passwordHash = await hashPassword(password);

    const user = await User.create({
      name: fullName.trim(),
      email: normalizedEmail,
      passwordHash,
      phone: phone?.trim() || '',
      globalRole: role,
      isEmailVerified: false,
    });

    // Generate email verification token (24h expiry)
    const rawToken = generateRandomToken(32);
    const tokenHash = hashToken(rawToken);

    await VerificationToken.create({
      purpose: 'verify_email',
      userId: user._id,
      email: normalizedEmail,
      tokenHash,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    // Send verification email
    try {
      await sendVerificationEmail(normalizedEmail, user.name, rawToken);
    } catch (err) {
      logger.error('Failed to send verification email', { error: err.message, email: normalizedEmail });
    }

    return {
      user: user.toSafeObject(),
    };
  }

  /**
   * Login user & create refresh session
   */
  async login({ email, password, deviceInfo = 'Unknown Browser', ip = '' }) {
    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
    if (!user) {
      // Constant time check against timing attack
      await hashPassword('dummy_password_for_timing');
      throw new AuthenticationError('Invalid email or password');
    }

    if (!user.isActive) {
      throw new AppError('This account has been deactivated. Please contact support.', 403, 'ACCOUNT_DEACTIVATED');
    }

    const isValidPassword = await verifyPassword(user.passwordHash, password);
    if (!isValidPassword) {
      throw new AuthenticationError('Invalid email or password');
    }

    // Generate tokens
    const accessToken = signAccessToken({
      userId: user._id.toString(),
      role: user.globalRole,
    });

    const rawRefreshToken = generateRandomToken(32);
    const refreshToken = signRefreshToken({
      userId: user._id.toString(),
      token: rawRefreshToken,
    });

    const tokenHash = hashToken(rawRefreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const session = await RefreshSession.create({
      userId: user._id,
      tokenHash,
      deviceInfo,
      ip,
      expiresAt,
    });

    return {
      user: user.toSafeObject(),
      accessToken,
      refreshToken,
      sessionId: session._id.toString(),
    };
  }

  /**
   * Refresh access token & rotate refresh token with reuse detection
   */
  async refresh(currentRefreshToken, deviceInfo = 'Unknown Browser', ip = '') {
    if (!currentRefreshToken) {
      throw new AuthenticationError('Refresh token required');
    }

    const decoded = verifyRefreshToken(currentRefreshToken);
    if (!decoded || !decoded.userId || !decoded.token) {
      throw new AuthenticationError('Invalid or expired refresh token');
    }

    const currentHash = hashToken(decoded.token);
    const session = await RefreshSession.findOne({ tokenHash: currentHash });

    if (!session) {
      throw new AuthenticationError('Session not found');
    }

    // Token reuse detection: if already revoked, revoke all sessions for this user family
    if (session.revokedAt) {
      logger.warn('Token reuse detected! Revoking all sessions for user', { userId: decoded.userId });
      await RefreshSession.updateMany(
        { userId: decoded.userId },
        { $set: { revokedAt: new Date() } }
      );
      throw new AuthenticationError('Session terminated due to security violation. Please log in again.');
    }

    const user = await User.findById(decoded.userId);
    if (!user || !user.isActive) {
      throw new AuthenticationError('User no longer active');
    }

    // Revoke old session (rotation)
    session.revokedAt = new Date();
    await session.save();

    // Create new rotated refresh token & session
    const newRawRefreshToken = generateRandomToken(32);
    const newRefreshToken = signRefreshToken({
      userId: user._id.toString(),
      token: newRawRefreshToken,
    });

    await RefreshSession.create({
      userId: user._id,
      tokenHash: hashToken(newRawRefreshToken),
      deviceInfo: deviceInfo || session.deviceInfo,
      ip: ip || session.ip,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    const newAccessToken = signAccessToken({
      userId: user._id.toString(),
      role: user.globalRole,
    });

    return {
      user: user.toSafeObject(),
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  }

  /**
   * Logout user by revoking current session
   */
  async logout(refreshTokenString) {
    if (refreshTokenString) {
      const decoded = verifyRefreshToken(refreshTokenString);
      if (decoded && decoded.token) {
        const tokenHash = hashToken(decoded.token);
        await RefreshSession.updateOne(
          { tokenHash },
          { $set: { revokedAt: new Date() } }
        );
      }
    }
    return { success: true };
  }

  /**
   * Verify email via one-time token
   */
  async verifyEmail(rawToken) {
    const tokenHash = hashToken(rawToken);

    const record = await VerificationToken.findOne({
      tokenHash,
      purpose: 'verify_email',
      usedAt: null,
      expiresAt: { $gt: new Date() },
    });

    if (!record) {
      throw new ValidationError('Invalid or expired email verification link');
    }

    record.usedAt = new Date();
    await record.save();

    const user = await User.findByIdAndUpdate(
      record.userId,
      { $set: { isEmailVerified: true } },
      { new: true }
    );

    return {
      success: true,
      user: user ? user.toSafeObject() : null,
    };
  }

  /**
   * Resend verification email
   */
  async resendVerification(userId) {
    const user = await User.findById(userId);
    if (!user) {
      throw new ValidationError('User not found');
    }

    if (user.isEmailVerified) {
      return { message: 'Email is already verified' };
    }

    // Invalidate prior verification tokens
    await VerificationToken.updateMany(
      { userId: user._id, purpose: 'verify_email', usedAt: null },
      { $set: { usedAt: new Date() } }
    );

    const rawToken = generateRandomToken(32);
    await VerificationToken.create({
      purpose: 'verify_email',
      userId: user._id,
      email: user.email,
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    await sendVerificationEmail(user.email, user.name, rawToken);

    return { success: true, message: 'Verification email sent' };
  }

  /**
   * Initiate forgot password flow
   */
  async forgotPassword(email) {
    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    // Always return generic success to prevent email enumeration
    if (!user || !user.isActive) {
      return { success: true, message: 'If an account exists, a reset link has been sent' };
    }

    // Invalidate existing reset tokens
    await VerificationToken.updateMany(
      { userId: user._id, purpose: 'reset_password', usedAt: null },
      { $set: { usedAt: new Date() } }
    );

    const rawToken = generateRandomToken(32);
    await VerificationToken.create({
      purpose: 'reset_password',
      userId: user._id,
      email: normalizedEmail,
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour expiry
    });

    try {
      await sendPasswordResetEmail(normalizedEmail, rawToken);
    } catch (err) {
      logger.error('Failed to send password reset email', { error: err.message, email: normalizedEmail });
    }

    return { success: true, message: 'If an account exists, a reset link has been sent' };
  }

  /**
   * Reset password with valid token
   */
  async resetPassword({ token: rawToken, password }) {
    const tokenHash = hashToken(rawToken);

    const record = await VerificationToken.findOne({
      tokenHash,
      purpose: 'reset_password',
      usedAt: null,
      expiresAt: { $gt: new Date() },
    });

    if (!record) {
      throw new ValidationError('Invalid or expired password reset link');
    }

    const user = await User.findById(record.userId);
    if (!user) {
      throw new ValidationError('User no longer exists');
    }

    const passwordHash = await hashPassword(password);
    user.passwordHash = passwordHash;
    await user.save();

    record.usedAt = new Date();
    await record.save();

    // Revoke all existing sessions for this user on password reset (AUTH-4)
    await RefreshSession.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );

    return { success: true, message: 'Password has been reset successfully. Please log in.' };
  }

  /**
   * List active sessions for user
   */
  async listSessions(userId, currentRefreshToken) {
    let currentHash = null;
    if (currentRefreshToken) {
      const decoded = verifyRefreshToken(currentRefreshToken);
      if (decoded && decoded.token) {
        currentHash = hashToken(decoded.token);
      }
    }

    const sessions = await RefreshSession.find({
      userId,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    return sessions.map(s => ({
      id: s._id.toString(),
      deviceInfo: s.deviceInfo,
      ip: s.ip,
      createdAt: s.createdAt,
      isCurrent: s.tokenHash === currentHash,
    }));
  }

  /**
   * Revoke a specific session
   */
  async revokeSession(userId, sessionId) {
    const result = await RefreshSession.findOneAndUpdate(
      { _id: sessionId, userId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );

    if (!result) {
      throw new ValidationError('Session not found or already revoked');
    }

    return { success: true };
  }

  /**
   * Revoke other sessions (except the current one)
   */
  async revokeOtherSessions(userId, currentRefreshToken) {
    let currentHash = null;
    if (currentRefreshToken) {
      const decoded = verifyRefreshToken(currentRefreshToken);
      if (decoded && decoded.token) {
        currentHash = hashToken(decoded.token);
      }
    }

    const filter = {
      userId,
      revokedAt: null,
    };

    if (currentHash) {
      filter.tokenHash = { $ne: currentHash };
    }

    await RefreshSession.updateMany(filter, { $set: { revokedAt: new Date() } });

    return { success: true };
  }
}

export const authService = new AuthService();
