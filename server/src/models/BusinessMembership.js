import mongoose from 'mongoose';

export const ALL_PERMISSIONS = [
  'profile.edit',
  'services.manage',
  'queues.manage',
  'queues.operate',
  'appointments.manage',
  'staff.manage',
  'analytics.view',
  'analytics.export',
];

export const DEFAULT_ROLE_PERMISSIONS = {
  owner: ALL_PERMISSIONS,
  manager: [
    'services.manage',
    'queues.manage',
    'queues.operate',
    'appointments.manage',
    'analytics.view',
    'analytics.export',
    'profile.edit',
    'staff.manage',
  ],
  staff: [
    'queues.operate',
    'appointments.manage',
  ],
};

const businessMembershipSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ['owner', 'manager', 'staff'],
      default: 'staff',
      index: true,
    },
    permissions: {
      type: [String],
      default: function () {
        return DEFAULT_ROLE_PERMISSIONS[this.role] || [];
      },
    },
    status: {
      type: String,
      enum: ['invited', 'active', 'revoked'],
      default: 'active',
      index: true,
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Compound unique index — one membership per user per business
businessMembershipSchema.index({ businessId: 1, userId: 1 }, { unique: true });

const BusinessMembership = mongoose.model('BusinessMembership', businessMembershipSchema);

export default BusinessMembership;
