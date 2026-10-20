import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    actorUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
      default: null,
      index: true,
    },
    action: {
      type: String,
      required: true,
      index: true,
    },
    entityType: {
      type: String,
      required: true,
    },
    entityId: {
      type: String,
      required: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false }, // Append-only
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

auditLogSchema.index({ businessId: 1, createdAt: -1 });

export async function logAuditEvent({ actorUserId, businessId, action, entityType, entityId, metadata = {} }) {
  try {
    return await AuditLog.create({
      actorUserId,
      businessId,
      action,
      entityType,
      entityId,
      metadata,
    });
  } catch {
    // Non-blocking audit logger
    return null;
  }
}

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

export default AuditLog;
