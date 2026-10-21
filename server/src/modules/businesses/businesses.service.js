import Business from '../../models/Business.js';
import BusinessMembership, { ALL_PERMISSIONS } from '../../models/BusinessMembership.js';
import User from '../../models/User.js';
import { logAuditEvent } from '../../models/AuditLog.js';
import { ConflictError, NotFoundError } from '../../utils/errors.js';

export class BusinessesService {
  /**
   * Register a new business (BIZ-1)
   */
  async createBusiness(userId, payload) {
    let slug = payload.slug.toLowerCase().trim();

    // Check slug collision
    const existing = await Business.findOne({ slug });
    if (existing) {
      slug = `${slug}-${Math.random().toString(36).substring(2, 6)}`;
    }

    const business = await Business.create({
      ...payload,
      contactEmail: payload.contactEmail || payload.email,
      slug,
      ownerId: userId,
      status: 'active', // Active upon creation in SaaS v1
    });

    // Create Owner membership with all permissions
    const membership = await BusinessMembership.create({
      businessId: business._id,
      userId,
      role: 'owner',
      permissions: ALL_PERMISSIONS,
      status: 'active',
    });

    // Ensure user has business_owner global role
    await User.findByIdAndUpdate(userId, {
      $set: { globalRole: 'business_owner' },
    });

    // Log audit event
    await logAuditEvent({
      actorUserId: userId,
      businessId: business._id,
      action: 'business.create',
      entityType: 'Business',
      entityId: business._id.toString(),
      metadata: { name: business.name, slug: business.slug },
    });

    return {
      business: business.toJSON(),
      membership: membership.toJSON(),
    };
  }

  /**
   * List all businesses the current user belongs to (BIZ-7)
   */
  async getMyBusinesses(userId) {
    const memberships = await BusinessMembership.find({
      userId,
      status: 'active',
    }).populate('businessId');

    return memberships
      .filter((m) => m.businessId) // Filter out any deleted businesses
      .map((m) => ({
        business: m.businessId.toJSON ? m.businessId.toJSON() : m.businessId,
        role: m.role,
        permissions: m.permissions,
        joinedAt: m.joinedAt,
      }));
  }

  /**
   * Public business profile by slug (for discovery and customers)
   */
  async getBusinessBySlug(slug) {
    const business = await Business.findOne({
      slug: slug.toLowerCase().trim(),
      status: { $in: ['active', 'pending'] },
    });

    if (!business) {
      throw new NotFoundError('Business not found');
    }

    return business.toJSON();
  }

  /**
   * Full business detail for authorized members
   */
  async getBusinessDetails(businessId) {
    const business = await Business.findById(businessId);
    if (!business) {
      throw new NotFoundError('Business not found');
    }
    return business.toJSON();
  }

  /**
   * Update business profile & settings (BIZ-3)
   */
  async updateBusiness(businessId, updates, actorUserId) {
    const allowed = [
      'name',
      'description',
      'category',
      'phone',
      'contactEmail',
      'address',
      'coordinates',
      'timezone',
      'settings',
    ];

    const filtered = {};
    for (const key of allowed) {
      if (updates[key] !== undefined) {
        filtered[key] = updates[key];
      }
    }

    const business = await Business.findByIdAndUpdate(
      businessId,
      { $set: filtered },
      { new: true, runValidators: true }
    );

    if (!business) {
      throw new NotFoundError('Business not found');
    }

    await logAuditEvent({
      actorUserId,
      businessId,
      action: 'business.update',
      entityType: 'Business',
      entityId: businessId.toString(),
      metadata: filtered,
    });

    return business.toJSON();
  }

  /**
   * Update weekly hours & holiday dates (BIZ-3)
   */
  async updateHours(businessId, { openingHours, holidayDates }, actorUserId) {
    const updates = {};
    if (openingHours) updates.openingHours = openingHours;
    if (holidayDates) updates.holidayDates = holidayDates;

    const business = await Business.findByIdAndUpdate(
      businessId,
      { $set: updates },
      { new: true }
    );

    if (!business) {
      throw new NotFoundError('Business not found');
    }

    await logAuditEvent({
      actorUserId,
      businessId,
      action: 'business.hours_update',
      entityType: 'Business',
      entityId: businessId.toString(),
      metadata: { hasHours: !!openingHours, holidaysCount: holidayDates?.length },
    });

    return business.toJSON();
  }

  /**
   * Claim existing listing (BIZ-2)
   */
  async claimBusiness(businessId, userId, { method, evidence }) {
    const business = await Business.findById(businessId);
    if (!business) {
      throw new NotFoundError('Business not found');
    }

    if (business.ownerId && business.status === 'active') {
      throw new ConflictError('This business is already claimed by an active owner');
    }

    await logAuditEvent({
      actorUserId: userId,
      businessId,
      action: 'business.claim_request',
      entityType: 'Business',
      entityId: businessId.toString(),
      metadata: { method, evidence },
    });

    return {
      success: true,
      message: 'Claim request submitted for verification',
    };
  }
}

export const businessesService = new BusinessesService();
