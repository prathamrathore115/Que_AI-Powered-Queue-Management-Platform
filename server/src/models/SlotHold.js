import mongoose from 'mongoose';
import crypto from 'crypto';

const slotHoldSchema = new mongoose.Schema(
  {
    holdToken: {
      type: String,
      required: true,
      unique: true,
      index: true,
      default: () => 'HOLD-' + crypto.randomBytes(16).toString('hex'),
    },
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true,
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    staffMemberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    startTime: {
      type: Date,
      required: true,
      index: true,
    },
    endTime: {
      type: Date,
      required: true,
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 }, // MongoDB automatic TTL deletion
      default: () => new Date(Date.now() + 5 * 60 * 1000), // 5 minutes hold
    },
  },
  {
    timestamps: true,
  }
);

const SlotHold = mongoose.model('SlotHold', slotHoldSchema);

export default SlotHold;
