import mongoose from 'mongoose';
import crypto from 'crypto';

const queueEntrySchema = new mongoose.Schema(
  {
    queueId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Queue',
      required: true,
      index: true,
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
      default: null,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    ticketNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    sequenceNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    customerName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
      maxlength: 100,
    },
    customerPhone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: '',
    },
    customerEmail: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 100,
      default: '',
    },
    partySize: {
      type: Number,
      default: 1,
      min: 1,
      max: 50,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    status: {
      type: String,
      enum: ['waiting', 'called', 'serving', 'completed', 'cancelled', 'skipped', 'no_show'],
      default: 'waiting',
      index: true,
    },
    source: {
      type: String,
      enum: ['walk_in', 'remote_app', 'appointment_checkin'],
      default: 'remote_app',
    },
    priority: {
      type: Number,
      default: 0, // 0 = Standard, 10 = VIP/Appointment, 20 = Urgent
    },
    assignedCounter: {
      type: String,
      trim: true,
      default: null,
    },
    servedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    trackerToken: {
      type: String,
      required: true,
      unique: true,
      index: true,
      default: () => crypto.randomBytes(24).toString('hex'),
    },
    joinedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    calledAt: {
      type: Date,
      default: null,
    },
    servedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    estimatedWaitMinutes: {
      type: Number,
      default: 0,
      min: 0,
    },
    predictionUpdatedAt: {
      type: Date,
      default: null,
    },
    predictionSource: {
      type: String,
      enum: ['model', 'baseline'],
      default: 'baseline',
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

// Compound indexes for high-throughput queries
queueEntrySchema.index({ queueId: 1, status: 1, sequenceNumber: 1 });
queueEntrySchema.index({ businessId: 1, status: 1, joinedAt: -1 });
queueEntrySchema.index({ userId: 1, status: 1, joinedAt: -1 });

const QueueEntry = mongoose.model('QueueEntry', queueEntrySchema);

export default QueueEntry;
