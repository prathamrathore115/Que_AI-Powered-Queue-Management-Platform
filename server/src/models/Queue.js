import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema(
  {
    name: { type: String, required: true }, // e.g., 'Counter 1', 'Window A'
    operatorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    isActive: { type: Boolean, default: true },
  },
  { _id: false }
);

const queueSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Queue name is required'],
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    prefix: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 4,
      default: 'A',
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      default: null,
    },
    status: {
      type: String,
      enum: ['open', 'paused', 'closed'],
      default: 'open',
      index: true,
    },
    capacity: {
      type: Number,
      default: 0, // 0 = unlimited
      min: 0,
    },
    maxPartySize: {
      type: Number,
      default: 6,
      min: 1,
      max: 50,
    },
    isVirtualAllowed: {
      type: Boolean,
      default: true,
    },
    isWalkInAllowed: {
      type: Boolean,
      default: true,
    },
    averageServiceMinutes: {
      type: Number,
      default: 15,
      min: 1,
      max: 480,
    },
    currentSequence: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastResetDate: {
      type: String, // YYYY-MM-DD
      default: () => new Date().toISOString().slice(0, 10),
    },
    counters: [counterSchema],
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    isDemo: {
      type: Boolean,
      default: false,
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

queueSchema.index({ businessId: 1, status: 1 });
queueSchema.index({ businessId: 1, isActive: 1 });

const Queue = mongoose.model('Queue', queueSchema);

export default Queue;
