import BusinessMembership, { DEFAULT_ROLE_PERMISSIONS } from '../../models/BusinessMembership.js';
import VerificationToken from '../../models/VerificationToken.js';
import User from '../../models/User.js';
import Business from '../../models/Business.js';
import { logAuditEvent } from '../../models/AuditLog.js';
import { generateRandomToken, hashToken } from '../../utils/security.js';
import { sendEmail } from '../../services/email.service.js';
import { ConflictError, NotFoundError, ValidationError, ForbiddenError } from '../../utils/errors.js';
import env from '../../config/env.js';

export class MembershipsService {
  async getMembers(businessId) {
    const members = await BusinessMembership.find({
      businessId,
      status: { $ne: 'revoked' },
    })
      .populate('userId', 'name email phone avatarUrl isEmailVerified')
      .populate('invitedBy', 'name email')
      .sort({ createdAt: -1 });

    return members.map((m) => {
      const json = m.toJSON();
      json.user = m.userId;
      delete json.userId;
      return json;
    });
  }

  async inviteMember(businessId, { email, role = 'staff', permissions }, actorUserId) {
    const normalizedEmail = email.toLowerCase().trim();

    const business = await Business.findById(businessId);
    if (!business) {
      throw new NotFoundError('Business not found');
    }

    // Check if target user already exists
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      const existingMember = await BusinessMembership.findOne({
        businessId,
        userId: existingUser._id,
        status: 'active',
      });
      if (existingMember) {
        throw new ConflictError('This user is already an active member of this business');
      }
    }

    const assignedPermissions = permissions || DEFAULT_ROLE_PERMISSIONS[role] || [];

    // Invalidate existing pending invites for this email + business
    await VerificationToken.updateMany(
      { businessId, email: normalizedEmail, purpose: 'invitation', usedAt: null },
      { $set: { usedAt: new Date() } }
    );

    const rawToken = generateRandomToken(32);
    const tokenHash = hashToken(rawToken);

    await VerificationToken.create({
      purpose: 'invitation',
      businessId,
      email: normalizedEmail,
      role,
      permissions: assignedPermissions,
      tokenHash,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    });

    const inviteUrl = `${env.CLIENT_ORIGIN}/invite/${rawToken}`;
    const subject = `Invitation to join ${business.name} on Que`;
    const html = `
      <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #6366f1;">You've been invited!</h2>
        <p>You have been invited to join <strong>${business.name}</strong> as <strong>${role}</strong> on Que.</p>
        <div style="margin: 28px 0;">
          <a href="${inviteUrl}" style="background-color: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; display: inline-block;">
            Accept Invitation
          </a>
        </div>
        <p style="color: #6b7280; font-size: 13px;">Or copy and paste this link: ${inviteUrl}</p>
        <p style="color: #9ca3af; font-size: 12px; margin-top: 32px;">This invitation link will expire in 7 days.</p>
      </div>
    `;

    await sendEmail({ to: normalizedEmail, subject, html, type: 'invitation' });

    await logAuditEvent({
      actorUserId,
      businessId,
      action: 'member.invite',
      entityType: 'BusinessMembership',
      entityId: normalizedEmail,
      metadata: { role, permissions: assignedPermissions },
    });

    return {
      success: true,
      message: `Invitation sent to ${normalizedEmail}`,
      token: rawToken, // Provided for dev environment testing
    };
  }

  async acceptInvitation(rawToken, userId) {
    const tokenHash = hashToken(rawToken);

    const tokenDoc = await VerificationToken.findOne({
      tokenHash,
      purpose: 'invitation',
      usedAt: null,
      expiresAt: { $gt: new Date() },
    });

    if (!tokenDoc) {
      throw new ValidationError('Invalid or expired invitation link');
    }

    const business = await Business.findById(tokenDoc.businessId);
    if (!business) {
      throw new NotFoundError('Business no longer exists');
    }

    // Check if membership exists
    let membership = await BusinessMembership.findOne({
      businessId: business._id,
      userId,
    });

    if (membership) {
      membership.role = tokenDoc.role;
      membership.permissions = tokenDoc.permissions;
      membership.status = 'active';
      membership.joinedAt = new Date();
      await membership.save();
    } else {
      membership = await BusinessMembership.create({
        businessId: business._id,
        userId,
        role: tokenDoc.role,
        permissions: tokenDoc.permissions,
        status: 'active',
      });
    }

    tokenDoc.usedAt = new Date();
    await tokenDoc.save();

    await logAuditEvent({
      actorUserId: userId,
      businessId: business._id,
      action: 'member.accept_invitation',
      entityType: 'BusinessMembership',
      entityId: membership._id.toString(),
      metadata: { role: tokenDoc.role },
    });

    return {
      success: true,
      business: business.toJSON(),
      membership: membership.toJSON(),
    };
  }

  async updateMember(businessId, memberId, { role, permissions }, actorUserId) {
    const membership = await BusinessMembership.findOne({
      _id: memberId,
      businessId,
    });

    if (!membership) {
      throw new NotFoundError('Membership not found');
    }

    if (membership.role === 'owner' && role && role !== 'owner') {
      const ownerCount = await BusinessMembership.countDocuments({
        businessId,
        role: 'owner',
        status: 'active',
      });
      if (ownerCount <= 1) {
        throw new ForbiddenError('Cannot demote the only owner of this business');
      }
    }

    if (role) membership.role = role;
    if (permissions) membership.permissions = permissions;

    await membership.save();

    await logAuditEvent({
      actorUserId,
      businessId,
      action: 'member.update',
      entityType: 'BusinessMembership',
      entityId: memberId.toString(),
      metadata: { role, permissions },
    });

    return membership.toJSON();
  }

  async revokeMember(businessId, memberId, actorUserId) {
    const membership = await BusinessMembership.findOne({
      _id: memberId,
      businessId,
    });

    if (!membership) {
      throw new NotFoundError('Membership not found');
    }

    if (membership.role === 'owner') {
      throw new ForbiddenError('Cannot revoke the business owner');
    }

    membership.status = 'revoked';
    await membership.save();

    await logAuditEvent({
      actorUserId,
      businessId,
      action: 'member.revoke',
      entityType: 'BusinessMembership',
      entityId: memberId.toString(),
    });

    return { success: true, message: 'Membership revoked' };
  }
}

export const membershipsService = new MembershipsService();
