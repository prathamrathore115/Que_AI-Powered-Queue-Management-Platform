import User from '../../models/User.js';
import RefreshSession from '../../models/RefreshSession.js';
import { hashPassword, verifyPassword } from '../../utils/security.js';
import { ValidationError, AuthenticationError } from '../../utils/errors.js';

export class UsersService {
  async getMe(userId) {
    const user = await User.findById(userId);
    if (!user) {
      throw new ValidationError('User not found');
    }
    return user.toSafeObject();
  }

  async updateMe(userId, updates) {
    const allowedFields = ['name', 'phone', 'timezone', 'notificationPreferences', 'uiPrefs', 'avatarUrl'];
    const filteredUpdates = {};

    for (const key of allowedFields) {
      if (updates[key] !== undefined) {
        filteredUpdates[key] = updates[key];
      }
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: filteredUpdates },
      { new: true, runValidators: true }
    );

    if (!user) {
      throw new ValidationError('User not found');
    }

    return user.toSafeObject();
  }

  async changePassword(userId, { currentPassword, newPassword }, _currentRefreshToken) {
    const user = await User.findById(userId).select('+passwordHash');
    if (!user) {
      throw new ValidationError('User not found');
    }

    const isValid = await verifyPassword(user.passwordHash, currentPassword);
    if (!isValid) {
      throw new AuthenticationError('Current password does not match');
    }

    user.passwordHash = await hashPassword(newPassword);
    await user.save();

    // Revoke all other active sessions (AUTH-5)
    await RefreshSession.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );

    return { success: true, message: 'Password changed successfully' };
  }

  async deactivateMe(userId) {
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { isActive: false } },
      { new: true }
    );

    if (!user) {
      throw new ValidationError('User not found');
    }

    // Revoke all sessions immediately (AUTH-8)
    await RefreshSession.updateMany(
      { userId },
      { $set: { revokedAt: new Date() } }
    );

    return { success: true, message: 'Account deactivated' };
  }
}

export const usersService = new UsersService();
